import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import Reveal from './components/Reveal'
import Ambient from './components/Ambient'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import TickerTape from './components/TickerTape'
import Login from './components/Login'
import LoadingTiles from './components/LoadingTiles'
import { SkeletonSwap } from './ui'
import PullIndicator from './components/PullIndicator'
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
import ShipsTile from './components/tiles/ShipsTile'
import IdeasTile from './components/tiles/IdeasTile'
import ReportTile from './components/tiles/ReportTile'
import InterviewTile from './components/tiles/InterviewTile'
import OutreachTile from './components/tiles/OutreachTile'
import AutoApplyTile from './components/tiles/AutoApplyTile'
import { makeAutoApply } from './lib/auto-apply'
import { weekRecap } from './data/recap'
import { lastApplied } from './data/last-applied'
import RecapTile from './components/tiles/RecapTile'
import { gsap, useGSAP, reducedMotion, EASE } from './lib/motion'
import { lightRooms, type Arrival } from './lib/arrival'
import { freshOpen, spendFreshOpen, takeFirstUnlock } from './lib/entrance'
import { ReadyContext } from './lib/ready'
import { PrivacyContext } from './lib/privacy-context'
import { supabase } from './lib/supabase'
import { enablePush } from './lib/push'
import { faceIdReady, faceIdSupported, getSetupOptions, setUpFaceId } from './lib/passkey'
import { loadDashboard, LIVE_TABLES } from './data/sources'
import { useLivePrices } from './hooks/useLivePrices'
import { useNow } from './hooks/useNow'
import { usePullToRefresh } from './hooks/usePullToRefresh'
import { useSwipePages } from './hooks/useSwipePages'
import { staleLine } from './data/stale'
import { StaleHint } from './lib/stale-hint'
import { countNew } from './lib/new-postings'
import { overdueWork } from './data/build'
import { LAYOUTS, pinnedView, rememberView, startView, togglePin, type Section, type TileId, type View } from './views'
import type { OutreachAction } from './data/outreach'
import type { DashboardData } from './data/types'

// stands in for the holdings list before the data shows up, kept stable so nothing reruns
// where i remember when i last looked at the jobs page
const SEEN_KEY = 'josh.hq:jobs-seen'
const NO_HOLDINGS: DashboardData['holdings'] = []

// how many columns each section's grid has on a laptop, written out so tailwind sees the classes
const SECTION_COLS: Record<NonNullable<Section['cols']>, string> = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' }

// decides between the lock screen and the dashboard, with the moving aurora behind both
export default function App() {
  // undefined while checking for a saved login, null when signed out
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  // true once i've just unlocked, so the dashboard picks up the logo right where the lock screen left it
  const [fromLock, setFromLock] = useState(false)

  // picks up a saved login and follows sign in and sign out
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_IN') setFromLock(true)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <>
      <Ambient />
      {/* same as the loading screen in index.html, until it knows if i'm signed in */}
      {supabase && session === undefined ? <div className="boot" role="status" aria-label="Loading">josh.hq<i /></div> : supabase && !session ? <Login db={supabase} /> : <Dashboard db={supabase} fromLock={fromLock} />}
    </>
  )
}

// the dashboard itself, on the real database or on sample data when db is null
function Dashboard({ db, fromLock }: { db: SupabaseClient | null; fromLock: boolean }) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  // how this open walks in: the slow walk after the first unlock, quick after later ones, the full one with nothing to unlock, or not at all
  const [arrival] = useState<Arrival | null>(() => (reducedMotion() ? null : fromLock ? (takeFirstUnlock() ? 'unlock' : 'quick') : freshOpen() ? 'full' : null))
  // true while the walk in is still on top of the page
  const [walking, setWalking] = useState(arrival !== null)
  // the lights are on, only the quick one doesn't start in the dark
  const [lit, setLit] = useState(arrival === null || arrival === 'quick')
  // true once i've moved to another page, the walk in is only for the first one
  const moved = useRef(false)
  const [view, setView] = useState<View>(startView)
  const [hidden, setHidden] = useState(true)
  const [note, setNote] = useState<string | null>(null)
  // the page the app opens on, set with a long press on a page button
  const [pinned, setPinned] = useState<View | null>(pinnedView)
  const pin = useCallback((v: View) => {
    const now = togglePin(v)
    setPinned(now)
    setNote(now ? `${v} is where the app opens now.` : 'Pin removed, the app opens on the page you used last.')
    setTimeout(() => setNote(null), 4000)
  }, [])
  // when i last left the jobs page, postings after it count as new (first visit counts nothing)
  const [jobsSeen, setJobsSeen] = useState(() => {
    try {
      const v = Number(localStorage.getItem(SEEN_KEY))
      return v > 0 ? v : Date.now()
    } catch {
      return Date.now()
    }
  })
  const grid = useRef<HTMLDivElement>(null)
  // the auto apply calls, the real edge function when signed in and fake ones on sample data
  const autoApply = useMemo(() => makeAutoApply(db), [db])

  // pulls in everything, and shows why when it can't
  const reload = useCallback(() => {
    return loadDashboard(db)
      .then(d => {
        setData(d)
        setError(null)
        return true
      })
      .catch((e: Error) => {
        setError(e.message)
        return false
      })
  }, [db])

  // dragging the page down on the phone reloads the data
  const { pull, busy, fresh } = usePullToRefresh(reload)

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

  // leaving the jobs page, or closing the app on it, marks everything there as seen
  useEffect(() => {
    if (view !== 'Jobs') return
    const save = () => {
      try { localStorage.setItem(SEEN_KEY, String(Date.now())) } catch { /* private mode, fine */ }
    }
    const onHide = () => document.visibilityState === 'hidden' && save()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      save()
      setJobsSeen(Date.now())
    }
  }, [view])

  // saves the current page so the app reopens on it
  useEffect(() => rememberView(view), [view])

  // keeps ?view= in the address so a refresh stays on the same page
  const pick = useCallback((v: View) => {
    // tapping the tab i'm already on glides back to the top
    if (v === view) {
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
      return
    }
    moved.current = true
    setView(v)
    const url = new URL(window.location.href)
    if (v === 'Overview') url.searchParams.delete('view')
    else url.searchParams.set('view', v)
    window.history.replaceState(null, '', url)
  }, [view])

  // swiping sideways on the phone moves between pages
  useSwipePages(view, pick)

  // the walk in calls these as the lights come on and once it's gone
  const lights = useCallback(() => setLit(true), [])
  const arrived = useCallback(() => setWalking(false), [])
  useEffect(spendFreshOpen, [])

  // sample prices keep ticking so the motion can be seen, real ones come from the database
  const prices = useLivePrices(data?.holdings ?? NO_HOLDINGS, !!data?.isSample)

  // things only start animating once the data is in and the lights are on
  const ready = lit && !!data

  // on the way in the lights come on tile by tile. after that, section labels slide in and tiles rise out of a blur every time the page changes
  useGSAP(
    () => {
      if (!ready || reducedMotion()) return
      if (arrival && !moved.current && grid.current) return lightRooms(grid.current, arrival)
      // the hover transition would fight the tween, so it's off until the tiles land
      gsap.set('[data-tile]', { transition: 'none' })
      gsap.from('[data-eyebrow]', { x: -12, opacity: 0, duration: 0.6, ease: EASE, stagger: 0.12 })
      gsap.from('[data-tile]', { y: 28, scale: 0.97, opacity: 0, filter: 'blur(10px)', duration: 0.9, ease: EASE, stagger: 0.08, clearProps: 'transform,opacity,filter,transition' })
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

  // approves or skips one of the team's pitches, then refreshes so it leaves the list
  const decide = useCallback(
    async (id: string, status: 'approved' | 'skipped') => {
      if (!db) return true
      const { data: res, error: err } = await db.functions.invoke('proposals-decide', { body: { id, status } })
      if (!err && res?.ok) reload()
      return !err && !!res?.ok
    },
    [db, reload],
  )

  // saves a linkedin draft decision (approve with the edited note, skip or sent), then refreshes
  const decideOutreach = useCallback(
    async (id: string, action: OutreachAction, note?: string) => {
      if (!db) return true
      const { data: res, error: err } = await db.functions.invoke('outreach-decide', { body: { id, action, note } })
      if (!err && res?.ok) reload()
      return !err && !!res?.ok
    },
    [db, reload],
  )

  // says go on a waiting change, github picks it up on its next team sync
  const goShip = useCallback(
    async (id: string) => {
      if (!db) return true
      const { data: res, error: err } = await db.functions.invoke('ship-approve', { body: { id } })
      if (!err && res?.ok) reload()
      return !err && !!res?.ok
    },
    [db, reload],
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

  // checked once a minute so the stale hints come and go on their own
  const now = useNow(60_000)

  // draws one tile by its id, the review list only shows on the overview when it has something in it
  const renderTile = (id: TileId) => {
    if (!data) return null
    const el = tileFor(id)
    // wraps the tile so it can show a stale hint without every tile knowing about it
    return el ? <StaleHint.Provider key={id} value={staleLine(data.sync, id, now)}>{el}</StaleHint.Provider> : null
  }
  const tileFor = (id: TileId) => {
    if (!data) return null
    switch (id) {
      case 'applications': return <ApplicationsTile key={id} pipeline={data.pipeline} sentThisWeek={view === 'Jobs' ? weekRecap(data, now).applied : undefined} last={view === 'Jobs' ? lastApplied(data.changes, now) : null} />
      case 'portfolio': return <PortfolioTile key={id} holdings={prices} accounts={data.accounts} totalValue={data.totalValue} history={data.history} />
      case 'today': return <TodayTile key={id} events={data.calendar} assignments={data.assignments} />
      case 'postings': return <PostingsTile key={id} postings={data.postings} since={view === 'Jobs' ? jobsSeen : undefined} autoApply={autoApply} />
      case 'review': return data.review.length || view === 'Jobs' ? <ReviewTile key={id} items={data.review} onAct={db ? actOnEmail : undefined} /> : null
      case 'changes': return <ChangesTile key={id} changes={data.changes} />
      case 'ai': return <AiDeskTile key={id} bot={data.bot} compact={view === 'Overview'} />
      case 'bot': return <BotTile key={id} desk={data.desk} bot={data.bot} />
      case 'deadline': return <DeadlineTile key={id} deadlines={data.deadlines} assignments={data.assignments} />
      case 'watchlist': return <WatchlistTile key={id} holdings={prices} watchlist={data.watchlist} source={data.isSample ? 'sample · live' : 'finnhub'} onAdd={db ? addWatch : undefined} onRemove={db ? removeWatch : undefined} />
      case 'holdings': return <HoldingsTile key={id} holdings={prices} accounts={data.accounts} cash={data.cash} history={data.history} />
      case 'news': return <NewsTile key={id} news={data.news} />
      case 'school': return <SchoolTile key={id} assignments={data.assignments} />
      case 'ships': return <ShipsTile key={id} ships={data.ships} wide={!data.proposals.some(p => p.status === 'new')} onGo={db ? goShip : undefined} />
      case 'interview': return data.deadlines.some(d => d.jobKind === 'interview') ? <InterviewTile key={id} deadlines={data.deadlines} postings={data.postings} /> : null
      case 'recap': return <RecapTile key={id} data={data} onOpenDesk={() => pick('AI desk')} />
      case 'report': return <ReportTile key={id} reports={data.reports} />
      case 'ideas': return data.proposals.some(p => p.status === 'new') ? <IdeasTile key={id} proposals={data.proposals} onDecide={db ? decide : undefined} /> : null
      case 'outreach': return <OutreachTile key={id} drafts={data.outreach} onDecide={db ? decideOutreach : undefined} />
      case 'autoapply': return <AutoApplyTile key={id} client={autoApply} />
    }
  }

  // one group of tiles under its small heading, skipped when none of its tiles have anything to show
  const renderSection = (section: Section) => {
    const tiles = section.tiles.map(renderTile).filter(Boolean)
    if (!tiles.length) return null
    return (
      <section key={section.title} aria-label={section.title} className="flex flex-col gap-3">
        <h2 data-eyebrow className="eyebrow m-0 px-1">{section.title}</h2>
        <div className={`grid grid-flow-dense grid-cols-2 gap-3.5 ${SECTION_COLS[section.cols ?? 4]}`}>{tiles}</div>
      </section>
    )
  }

  return (
    <ReadyContext.Provider value={ready}>
      <PrivacyContext.Provider value={hidden}>
        <PullIndicator pull={pull} busy={busy} fresh={fresh} />
        {walking && arrival && <Reveal how={arrival} onLights={lights} onDone={arrived} />}
        <div className="flex min-h-screen flex-col md:flex-row">
          <Sidebar active={view} onPick={pick} pinned={pinned} onPin={pin} onAlerts={db ? alerts : undefined} onFaceId={needsFaceId ? faceId : undefined} onSignOut={db ? () => db.auth.signOut() : undefined} note={note} badges={{ Jobs: data ? countNew(data.postings, jobsSeen) : 0 }} dots={{ School: data ? overdueWork(data.assignments, now).length > 0 : false }} />
          {/* the extra bottom padding on the phone keeps the last tile clear of the tab bar */}
          <main className="mx-auto flex w-full min-w-0 max-w-[1280px] flex-1 flex-col gap-7 px-4 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] pt-5 md:px-9 md:pb-10 md:pt-8">
            {error && (
              <p role="alert" className="glass m-0 rounded-[16px] px-4 py-3 text-sm text-down">
                Couldn’t load the dashboard: {error}
                {/* with nothing on screen yet there's no other way to try again */}
                {!data && (
                  <button type="button" onClick={reload} className="ml-3 min-h-11 rounded-full border border-white/15 bg-white/[0.06] px-4 text-ink">
                    Try again
                  </button>
                )}
              </p>
            )}
            {/* quiet placeholders for when the page is open but the data isn't in yet, they blur away when the real page lands */}
            {/* the loading line screen readers hear, the skeleton itself is hidden from them */}
            <p role="status" className="sr-only">{!data && !error ? "Loading your dashboard" : ""}</p>
            {/* one full width column, so the wide price tape on markets can't stretch the whole page sideways */}
            <SkeletonSwap className="min-w-0 grid-cols-[minmax(0,1fr)]" loading={!data && !error && lit} skeleton={<LoadingTiles />}>
              {data && (
                <div className={`flex flex-col gap-7 ${ready ? '' : 'opacity-0'}`}>
                  <Header name="Josh" isSample={data.isSample} hidden={hidden} onToggleHidden={() => setHidden(h => !h)} sync={data.sync} />
                  {/* the scrolling prices only live on the markets page now, to keep the rest calm */}
                  {view === 'Markets' && prices.length > 0 && <TickerTape holdings={prices} />}
                  <div ref={grid} key={view} className="flex flex-col gap-8">
                    {LAYOUTS[view].map(renderSection)}
                  </div>
                </div>
              )}
            </SkeletonSwap>
          </main>
        </div>
      </PrivacyContext.Provider>
    </ReadyContext.Provider>
  )
}
