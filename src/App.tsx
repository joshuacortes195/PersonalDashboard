import { useCallback, useEffect, useRef, useState } from 'react'
import BootIntro from './components/BootIntro'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import TickerTape from './components/TickerTape'
import ApplicationsTile from './components/tiles/ApplicationsTile'
import PortfolioTile from './components/tiles/PortfolioTile'
import TodayTile from './components/tiles/TodayTile'
import PostingsTile from './components/tiles/PostingsTile'
import AiDeskTile from './components/tiles/AiDeskTile'
import DeadlineTile from './components/tiles/DeadlineTile'
import ServersTile from './components/tiles/ServersTile'
import WatchlistTile from './components/tiles/WatchlistTile'
import { gsap, useGSAP, reducedMotion, EASE } from './lib/motion'
import { ReadyContext } from './lib/ready'
import { loadDashboard } from './data/sources'
import { useLivePrices } from './hooks/useLivePrices'
import { LAYOUTS, type TileId, type View } from './views'
import type { DashboardData } from './data/types'

// stands in for the holdings list before the data shows up, kept stable so nothing reruns
const NO_HOLDINGS: DashboardData['holdings'] = []

export default function App() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [booted, setBooted] = useState(false)
  const [view, setView] = useState<View>('Overview')
  const grid = useRef<HTMLDivElement>(null)

  // pulls in everything once when the page opens
  useEffect(() => {
    loadDashboard().then(setData)
  }, [])

  // the boot screen calls this when it's done
  const finishBoot = useCallback(() => setBooted(true), [])

  // prices that keep ticking, only while the data is the sample set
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

  // draws one tile by its id
  const renderTile = (id: TileId) => {
    if (!data) return null
    switch (id) {
      case 'applications': return <ApplicationsTile key={id} pipeline={data.pipeline} />
      case 'portfolio': return <PortfolioTile key={id} holdings={prices} />
      case 'today': return <TodayTile key={id} items={data.calendar} />
      case 'postings': return <PostingsTile key={id} postings={data.postings} />
      case 'ai': return <AiDeskTile key={id} signal={data.signal} />
      case 'deadline': return <DeadlineTile key={id} deadline={data.deadline} />
      case 'servers': return <ServersTile key={id} servers={data.servers} />
      case 'watchlist': return <WatchlistTile key={id} holdings={prices} source={data.isSample ? 'sample · live' : 'live'} />
    }
  }

  return (
    <ReadyContext.Provider value={ready}>
      {!booted && <BootIntro onDone={finishBoot} />}
      <div className="flex min-h-screen flex-col md:flex-row">
        <Sidebar active={view} onPick={setView} />
        <main className="flex min-w-0 flex-1 flex-col gap-[18px] px-5 py-6 md:px-8 md:py-7">
          {data && (
            <>
              <Header name="Josh" location={data.location} tempF={data.tempF} isSample={data.isSample} />
              <TickerTape holdings={prices} />
              <div ref={grid} key={view} className={`grid grid-flow-dense grid-cols-1 gap-3.5 md:grid-cols-4 ${ready ? '' : 'invisible'}`}>
                {LAYOUTS[view].map(renderTile)}
              </div>
            </>
          )}
        </main>
      </div>
    </ReadyContext.Provider>
  )
}
