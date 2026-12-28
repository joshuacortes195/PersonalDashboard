import { useRef } from 'react'
import { Bell, Pin, BriefcaseBusiness, ScanFace, Cpu, GraduationCap, LayoutGrid, LineChart, LogOut } from 'lucide-react'
import Wordmark from './Wordmark'
import { VIEWS, type View } from '../views'
import { GlidePill, HoldButton } from '../ui'

// an icon for each page in the menu
const icons: Record<View, typeof LayoutGrid> = {
  Overview: LayoutGrid,
  Jobs: BriefcaseBusiness,
  Markets: LineChart,
  'AI desk': Cpu,
  School: GraduationCap,
}

// the short names that fit under the icons in the phone tab bar
const short: Record<View, string> = { Overview: 'Home', Jobs: 'Jobs', Markets: 'Markets', 'AI desk': 'AI', School: 'School' }

type Props = {
  active: View
  onPick: (view: View) => void
  // the page the app opens on, and what a long press on a page does
  pinned?: View | null
  onPin?: (view: View) => void
  // only passed in when signed in to the real database
  onAlerts?: () => void
  // only passed in while this device doesn't have face id yet
  onFaceId?: () => void
  onSignOut?: () => void
  note?: string | null
  // small counts shown on a page's button, like new postings on jobs
  badges?: Partial<Record<View, number>>
  // pages that get a small plain dot, like late work on school
  dots?: Partial<Record<View, boolean>>
}

// the round icon buttons for face id, alerts and sign out
function Actions({ onAlerts, onFaceId, onSignOut, wide }: Pick<Props, 'onAlerts' | 'onFaceId' | 'onSignOut'> & { wide: boolean }) {
  const btn = wide
    ? 'flex min-h-11 items-center gap-2.5 rounded-[12px] px-3 text-sm text-ink-soft transition-colors hover:text-ink'
    : 'grid size-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-ink-soft transition-colors hover:text-ink'
  return (
    <>
      {/* sets up face id unlock on this device, gold so it's easy to find until it's done */}
      {onFaceId && (
        <button type="button" onClick={onFaceId} aria-label="Set up Face ID" className={`${btn} text-gold`}>
          <ScanFace size={16} strokeWidth={1.8} aria-hidden="true" />
          {wide && 'Set up Face ID'}
        </button>
      )}
      {onAlerts && (
        <button type="button" onClick={onAlerts} aria-label="Alerts on this device" className={btn}>
          <Bell size={16} strokeWidth={1.8} aria-hidden="true" />
          {wide && 'Alerts on this device'}
        </button>
      )}
      {/* sign out is a hold, so one stray tap can't log me out */}
      {onSignOut && (
        <HoldButton label="Hold to sign out" onConfirm={onSignOut} wrapClassName={wide ? 'w-full' : ''} className={`${btn} ${wide ? 'w-full' : ''}`}>
          <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
          {wide && 'Sign out'}
        </HoldButton>
      )}
    </>
  )
}

// the menu: a frosted sidebar on a laptop, and on the phone a slim top bar plus an ios style tab bar along the bottom
export default function Sidebar({ active, onPick, pinned, onPin, onAlerts, onFaceId, onSignOut, note, badges, dots }: Props) {
  // the two rows of pages, the glide pill sits behind the active one in each
  const sideList = useRef<HTMLDivElement>(null)
  const tabList = useRef<HTMLDivElement>(null)

  // a long press pins the page, the tap that follows the press is swallowed so it doesn't also switch pages
  const holdTimer = useRef<number | undefined>(undefined)
  const held = useRef(false)
  const holdProps = (view: View) => ({
    onPointerDown: () => {
      held.current = false
      window.clearTimeout(holdTimer.current)
      holdTimer.current = window.setTimeout(() => {
        held.current = true
        onPin?.(view)
      }, 550)
    },
    onPointerUp: () => window.clearTimeout(holdTimer.current),
    onPointerLeave: () => window.clearTimeout(holdTimer.current),
    onPointerCancel: () => window.clearTimeout(holdTimer.current),
    // phones show a context menu on a long press, not wanted on the tabs
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => {
      if (held.current) { held.current = false; return }
      onPick(view)
    },
  })

  return (
    <>
      {/* laptop: the sidebar down the left */}
      <nav data-shell aria-label="Dashboard sections" className="glass-bar sticky top-0 hidden h-screen w-[230px] shrink-0 flex-col gap-1 border-r border-white/[0.06] px-3.5 py-7 md:flex">
        <div className="px-3 pb-6">
          <Wordmark home className="text-[21px]" />
        </div>
        <div ref={sideList} className="relative flex flex-col gap-1">
          {/* the pill that slides to the page you're on */}
          <GlidePill hostRef={sideList} activeKey={active} className="border border-white/10 bg-white/[0.07]" />
          {VIEWS.map(view => {
            const Icon = icons[view]
            const on = view === active
            return (
              <button
                key={view}
                type="button"
                data-view={view}
                aria-current={on ? 'page' : undefined}
                {...holdProps(view)}
                className={`relative flex min-h-11 items-center gap-2.5 rounded-[12px] px-3 text-left text-sm font-medium transition-colors duration-300 ${on ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
              >
                {/* the icon sits in its own wrapper so it stays in front of the label when it switches color */}
                <span className="grid place-items-center"><Icon size={16} strokeWidth={1.8} className={on ? 'text-gold' : ''} aria-hidden="true" /></span>
                <span>{view}</span>
                {pinned === view && <Pin size={11} strokeWidth={2} aria-label="opens on this page" className="text-ink-soft" />}
                {!!badges?.[view] && !on && (
                  <span aria-label={`${badges[view]} new`} className="ml-auto rounded-full bg-gold px-1.5 text-[11px] font-bold leading-[18px] text-black">{badges[view]}</span>
                )}
                {/* plain dot for something that needs a look */}
                {!!dots?.[view] && !on && !badges?.[view] && (
                  <span aria-label="needs a look" className="ml-auto size-2 rounded-full bg-gold" />
                )}
              </button>
            )
          })}
        </div>
        <div className="mt-auto flex flex-col gap-1">
          <Actions onAlerts={onAlerts} onFaceId={onFaceId} onSignOut={onSignOut} wide />
        </div>
      </nav>

      {/* phone: the logo and the round action buttons, under the clock and notch */}
      <div data-shell className="glass-bar sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] pb-2.5 pl-[calc(env(safe-area-inset-left)+1.25rem)] pr-[calc(env(safe-area-inset-right)+1.25rem)] pt-[calc(env(safe-area-inset-top)+0.6rem)] md:hidden">
        <Wordmark home className="text-[19px]" />
        <div className="flex items-center gap-2">
          <Actions onAlerts={onAlerts} onFaceId={onFaceId} onSignOut={onSignOut} wide={false} />
        </div>
      </div>

      {/* phone: the tab bar pinned to the bottom, above the home bar */}
      <nav data-shell aria-label="Dashboard sections" className="glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.06] pb-[calc(env(safe-area-inset-bottom)+0.35rem)] pl-[calc(env(safe-area-inset-left)+0.5rem)] pr-[calc(env(safe-area-inset-right)+0.5rem)] pt-1.5 md:hidden">
        {/* one equal column per page, so adding or removing a page never leaves a gap */}
        <div ref={tabList} className="relative grid" style={{ gridTemplateColumns: `repeat(${VIEWS.length}, minmax(0, 1fr))` }}>
          {/* same glide pill for the phone tab bar */}
          <GlidePill hostRef={tabList} activeKey={active} className="bg-white/[0.07]" />
          {VIEWS.map(view => {
            const Icon = icons[view]
            const on = view === active
            return (
              <button
                key={view}
                type="button"
                data-view={view}
                aria-current={on ? 'page' : undefined}
                aria-label={view}
                {...holdProps(view)}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-300 ${on ? 'text-ink' : 'text-ink-soft'}`}
              >
                <span className="relative grid place-items-center">
                  <Icon size={20} strokeWidth={on ? 2 : 1.7} className={on ? 'text-gold' : ''} aria-hidden="true" />
                  {/* count of new things on this page */}
                  {!!badges?.[view] && !on && (
                    <span aria-label={`${badges[view]} new`} className="absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold leading-4 text-black">{badges[view]}</span>
                  )}
                  {/* plain dot for something that needs a look */}
                  {!!dots?.[view] && !on && !badges?.[view] && (
                    <span aria-label="needs a look" className="absolute -right-1.5 -top-0.5 size-2 rounded-full bg-gold" />
                  )}
                </span>
                <span>{short[view]}</span>
                {/* tiny pin on the page the app opens on */}
                {pinned === view && <Pin size={9} strokeWidth={2.2} aria-label="opens on this page" className="absolute right-2 top-1.5 text-ink-soft" />}
              </button>
            )
          })}
        </div>
      </nav>

      {/* what happened after tapping a menu button, floats above the tab bar on a phone */}
      {note && (
        <p className="glass-bar fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 m-0 rounded-[16px] border border-white/10 px-4 py-3 text-sm text-ink md:bottom-6 md:left-auto md:right-6 md:max-w-sm" role="status">
          {note}
        </p>
      )}
    </>
  )
}
