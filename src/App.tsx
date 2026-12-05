import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import BootIntro from './components/BootIntro'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import TickerTape from './components/TickerTape'
import Login from './components/Login'
import SyncStrip from './components/SyncStrip'
import ApplicationsTile from './components/tiles/ApplicationsTile'
import PortfolioTile from './components/tiles/PortfolioTile'
import TodayTile from './components/tiles/TodayTile'
import PostingsTile from './components/tiles/PostingsTile'
import ReviewTile from './components/tiles/ReviewTile'
import ChangesTile from './components/tiles/ChangesTile'
import AiDeskTile from './components/tiles/AiDeskTile'
import BotTile from './components/tiles/BotTile'
import DeadlineTile from './components/tiles/DeadlineTile'
import WatchlistTile from './components/tiles/WatchlistTile'
import HoldingsTile from './components/tiles/HoldingsTile'
import NewsTile from './components/tiles/NewsTile'
import SchoolTile from './components/tiles/SchoolTile'
import ActivityTile from './components/tiles/ActivityTile'
import GolfTile from './components/tiles/GolfTile'
import { gsap, useGSAP, reducedMotion, EASE } from './lib/motion'
import { ReadyContext } from './lib/ready'
import { PrivacyContext } from './lib/privacy-context'
import { supabase } from './lib/supabase'
import { enablePush } from './lib/push'
import { faceIdReady, faceIdSupported, getSetupOptions, setUpFaceId } from './lib/passkey'
import { loadDashboard, LIVE_TABLES } from './data/sources'
import { useLivePrices } from './hooks/useLivePrices'
import { LAYOUTS, viewFromUrl, type TileId, type View } from './views'
import type { DashboardData } from './data/types'

// stands in for the holdings list before the data shows up, kept stable so nothing reruns
const NO_HOLDINGS: DashboardData['holdings'] = []

// decides between the sign in screen and the dashboard
export default function App() {
  // undefined while checking for a saved login, null when signed out
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)

  // picks up a saved login and follows sign in and sign out
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (supabase && session === undefined) return null
  if (supabase && !session) return <Login db={supabase} />
  return <Dashboard db={supabase} />
}

// the dashboard itself, on the real database or on sample data when db is null
function Dashboard({ db }: { db: SupabaseClient | null }) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [booted, setBooted] = useState(false)
  const [view, setView] = useState<View>(viewFromUrl)
  const [hidden, setHidden] = useState(true)
  const [note, setNote] = useState<string | null>(null)
  const grid = useRef<HTMLDivElement>(null)

  // pulls in everything, and shows why when it can't
  const reload = useCallback(() => {
    loadDashboard(db)
      .then(d => {
        setData(d)
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
  }, [db])

  // first load
  useEffect(() => {
    reload()
  }, [reload])

  // refreshes when a synced table changes, when i come back to the tab, and every 5 minutes
  useEffect(() => {
    let timer: number | undefined
    const soon = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(reload, 1500)
    }
    const onFocus = () => document.visibilityState === 'visible' && soon()
    document.addEventListener('visibilitychange', onFocus)
    const every = window.setInterval(reload, 5 * 60_000)
    const channel = db?.channel('live')
    if (channel) {
      for (const table of LIVE_TABLES) channel.on('postgres_changes', { event: '*', schema: 'public', table }, soon)
      channel.subscribe()
    }
    return () => {
      window.clearTimeout(timer)
      window.clearInterval(every)
      document.removeEventListener('visibilitychange', onFocus)
      if (channel) db?.removeChannel(channel)
    }
  }, [db, reload])

  // keeps ?view= in the address so a refresh stays on the same page
  const pick = useCallback((v: View) => {
    setView(v)
    const url = new URL(window.location.href)
    if (v === 'Overview') url.searchParams.delete('view')
    else url.searchParams.set('view', v)
    window.history.replaceState(null, '', url)
  }, [])

  // the boot screen calls this when it's done
  const finishBoot = useCallback(() => setBooted(true), [])

  // sample prices keep ticking so the motion can be seen, real ones come from the database
  const prices = useLivePrices(data?.holdings ?? NO_HOLDINGS, !!data?.isSample)

  // things only start animating once the data is in and the boot screen is gone
  const ready = booted && !!data

  // tiles rise out of a blur one after another, every time the page changes
  useGSAP(
    () => {
      if (!ready || reducedMotion()) return
      // the hover transition would fight the tween, so it's off until the tiles land
      gsap.set('[data-tile]', { transition: 'none' })
      gsap.from('[data-tile]', { y: 18, scale: 0.98, opacity: 0, filter: 'blur(8px)', duration: 0.8, ease: EASE, stagger: 0.07, clearProps: 'all' })
    },
    { scope: grid, dependencies: [ready, view] },
  )

  // files or dismisses a job email through the edge function that talks to resumefit
  const actOnEmail = useCallback(
    async (id: string, body: object) => {
      if (!db) return true
      const { data: res, error: err } = await db.functions.invoke('jobs-review', { body: { id, ...body } })
      return !err && !!res?.ok
    },
    [db],
  )

  // adds or removes a watchlist ticker, then refreshes so the change shows
  const addWatch = useCallback(
    async (symbol: string) => {
      if (!db) return false
      const { error: err } = await db.from('watchlist').insert({ symbol })
      if (!err) reload()
      return !err
    },
    [db, reload],
  )
  const removeWatch = useCallback(
    async (symbol: string) => {
      if (!db) return false
      const { error: err } = await db.from('watchlist').delete().eq('symbol', symbol)
      if (!err) reload()
      return !err
    },
    [db, reload],
  )

  // face id setup, the challenge is fetched early because the iphone only starts face id right after a tap
  const [faceIdSetup, setFaceIdSetup] = useState<Awaited<ReturnType<typeof getSetupOptions>> | null>(null)
  const [needsFaceId, setNeedsFaceId] = useState(() => !!db && faceIdSupported() && !faceIdReady())
  useEffect(() => {
    if (db && needsFaceId && !faceIdSetup) getSetupOptions(db).then(setFaceIdSetup, () => {})
  }, [db, needsFaceId, faceIdSetup])

  // sets up face id on this device from the menu button
  const faceId = useCallback(async () => {
    if (!db) return
    // if the early fetch failed, it tries again now and says why if it still can't
    if (!faceIdSetup) {
      setNote('Getting Face ID ready...')
      try {
        setFaceIdSetup(await getSetupOptions(db))
        setNote('Face ID is ready, tap Face ID again.')
      } catch (err) {
        setNote(`Face ID setup could not start: ${err instanceof Error ? err.message : String(err)}`)
      }
      setTimeout(() => setNote(null), 12000)
      return
    }
    const message = await setUpFaceId(db, faceIdSetup)
    setNote(message)
    setFaceIdSetup(null)
    if (faceIdReady()) setNeedsFaceId(false)
    setTimeout(() => setNote(null), 8000)
  }, [db, faceIdSetup])

  // turns on push alerts for this device
  const alerts = useCallback(async () => {
    if (!db) return
    setNote('Turning on alerts...')
    setNote(await enablePush(db))
    // clears the message after a bit so it doesn't sit over the page
    setTimeout(() => setNote(null), 8000)
  }, [db])

  // draws one tile by its id, the review list only shows on the overview when it has something in it
  const renderTile = (id: TileId) => {
    if (!data) return null
    switch (id) {
      case 'applications': return <ApplicationsTile key={id} pipeline={data.pipeline} half={view === 'Overview'} />
      case 'portfolio': return <PortfolioTile key={id} holdings={prices} totalValue={data.totalValue} history={data.history} half={view === 'Overview'} />
      case 'today': return <TodayTile key={id} events={data.calendar} assignments={data.assignments} />
      case 'postings': return <PostingsTile key={id} postings={data.postings} />
      case 'review': return data.review.length || view === 'Jobs' ? <ReviewTile key={id} items={data.review} onAct={db ? actOnEmail : undefined} /> : null
      case 'changes': return <ChangesTile key={id} changes={data.changes} />
      case 'ai': return <AiDeskTile key={id} signals={data.signals} bot={data.bot} />
      case 'bot': return <BotTile key={id} signals={data.signals} bot={data.bot} />
      case 'deadline': return <DeadlineTile key={id} deadlines={data.deadlines} assignments={data.assignments} />
      case 'watchlist': return <WatchlistTile key={id} holdings={prices} watchlist={data.watchlist} source={data.isSample ? 'sample · live' : 'finnhub'} onAdd={db ? addWatch : undefined} onRemove={db ? removeWatch : undefined} />
      case 'holdings': return <HoldingsTile key={id} holdings={prices} cash={data.cash} />
      case 'news': return <NewsTile key={id} news={data.news} />
      case 'school': return <SchoolTile key={id} assignments={data.assignments} />
      case 'activity': return <ActivityTile key={id} activities={data.activities} compact={view === 'Overview'} />
      case 'golf': return <GolfTile key={id} deals={data.golf} />
    }
  }

  return (
    <ReadyContext.Provider value={ready}>
      <PrivacyContext.Provider value={hidden}>
        {!booted && <BootIntro onDone={finishBoot} />}
        <div className="flex min-h-screen flex-col md:flex-row">
          <Sidebar active={view} onPick={pick} onAlerts={db ? alerts : undefined} onFaceId={needsFaceId ? faceId : undefined} onSignOut={db ? () => db.auth.signOut() : undefined} note={note} />
          <main className="flex min-w-0 flex-1 flex-col gap-[18px] px-5 py-6 md:px-8 md:py-7">
            {error && (
              <p role="alert" className="m-0 rounded-[12px] border border-down/40 px-4 py-3 text-sm text-down">
                Couldn’t load the dashboard: {error}
              </p>
            )}
            {data && (
              <>
                <Header name="Josh" isSample={data.isSample} hidden={hidden} onToggleHidden={() => setHidden(h => !h)} />
                {prices.length > 0 && <TickerTape holdings={prices} />}
                <div ref={grid} key={view} className={`grid grid-flow-dense grid-cols-2 gap-3.5 md:grid-cols-4 ${ready ? '' : 'invisible'}`}>
                  {LAYOUTS[view].map(renderTile)}
                </div>
                <SyncStrip sync={data.sync} />
              </>
            )}
          </main>
        </div>
      </PrivacyContext.Provider>
    </ReadyContext.Provider>
  )
}
