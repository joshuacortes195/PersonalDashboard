import { useEffect, useRef, type RefObject } from 'react'
import { Bell, Flag, BriefcaseBusiness, ScanFace, Cpu, GraduationCap, LayoutGrid, LineChart, LogOut } from 'lucide-react'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { VIEWS, type View } from '../views'

// an icon for each page in the menu
const icons: Record<View, typeof LayoutGrid> = {
  Overview: LayoutGrid,
  Jobs: BriefcaseBusiness,
  Markets: LineChart,
  'AI desk': Cpu,
  School: GraduationCap,
  Golf: Flag,
}

// the short names that fit under the icons in the phone tab bar
const short: Record<View, string> = { Overview: 'Home', Jobs: 'Jobs', Markets: 'Markets', 'AI desk': 'AI', School: 'School', Golf: 'Golf' }

type Props = {
  active: View
  onPick: (view: View) => void
  // only passed in when signed in to the real database
  onAlerts?: () => void
  // only passed in while this device doesn't have face id yet
  onFaceId?: () => void
  onSignOut?: () => void
  note?: string | null
  // small counts shown on a page's button, like new postings on jobs
  badges?: Partial<Record<View, number>>
}

// slides a highlight behind whichever page button is active in a list
function usePill(list: RefObject<HTMLDivElement | null>, pill: RefObject<HTMLSpanElement | null>, active: View) {
  useGSAP(
    () => {
      const btn = list.current?.querySelector<HTMLElement>(`[data-view="${active}"]`)
      if (!btn || !pill.current) return
      const to = { x: btn.offsetLeft, y: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight }
      if (reducedMotion()) gsap.set(pill.current, to)
      else gsap.to(pill.current, { ...to, duration: 0.5, ease: EASE })
      // the active icon gives a small hop when it's picked
      const icon = btn.querySelector('svg')
      if (icon && !reducedMotion()) gsap.fromTo(icon, { y: 0 }, { y: -4, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 1 })
    },
    { dependencies: [active] },
  )
  // snaps the highlight back under the active page when the window changes size, like rotating the phone
  useEffect(() => {
    const snap = () => {
      const btn = list.current?.querySelector<HTMLElement>(`[data-view="${active}"]`)
      if (btn && pill.current) gsap.set(pill.current, { x: btn.offsetLeft, y: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight })
    }
    window.addEventListener('resize', snap)
    return () => window.removeEventListener('resize', snap)
  }, [list, pill, active])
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
      {onSignOut && (
        <button type="button" onClick={onSignOut} aria-label="Sign out" className={btn}>
          <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
          {wide && 'Sign out'}
        </button>
      )}
    </>
  )
}

// the menu: a frosted sidebar on a laptop, and on the phone a slim top bar plus an ios style tab bar along the bottom
export default function Sidebar({ active, onPick, onAlerts, onFaceId, onSignOut, note, badges }: Props) {
  const sideList = useRef<HTMLDivElement>(null)
  const sidePill = useRef<HTMLSpanElement>(null)
  const tabList = useRef<HTMLDivElement>(null)
  const tabPill = useRef<HTMLSpanElement>(null)
  usePill(sideList, sidePill, active)
  usePill(tabList, tabPill, active)

  return (
    <>
      {/* laptop: the sidebar down the left */}
      <nav aria-label="Dashboard sections" className="glass-bar sticky top-0 hidden h-screen w-[230px] shrink-0 flex-col gap-1 border-r border-white/[0.06] px-3.5 py-7 md:flex">
        <div className="px-3 pb-6 text-[21px] font-bold tracking-[-0.03em]">
          josh<span className="text-gold">.</span>hq
        </div>
        <div ref={sideList} className="relative flex flex-col gap-1">
          <span ref={sidePill} aria-hidden="true" className="absolute left-0 top-0 rounded-[12px] border border-white/10 bg-white/[0.07]" />
          {VIEWS.map(view => {
            const Icon = icons[view]
            const on = view === active
            return (
              <button
                key={view}
                type="button"
                data-view={view}
                aria-current={on ? 'page' : undefined}
                onClick={() => onPick(view)}
                className={`relative flex min-h-11 items-center gap-2.5 rounded-[12px] px-3 text-left text-sm font-medium transition-colors duration-300 ${on ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
              >
                {/* the icon sits in its own wrapper so it stays in front of the label when it switches color */}
                <span className="grid place-items-center"><Icon size={16} strokeWidth={1.8} className={on ? 'text-gold' : ''} aria-hidden="true" /></span>
                <span>{view}</span>
                {!!badges?.[view] && !on && (
                  <span aria-label={`${badges[view]} new`} className="ml-auto rounded-full bg-gold px-1.5 text-[11px] font-bold leading-[18px] text-black">{badges[view]}</span>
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
      <div className="glass-bar sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] pb-2.5 pl-[calc(env(safe-area-inset-left)+1.25rem)] pr-[calc(env(safe-area-inset-right)+1.25rem)] pt-[calc(env(safe-area-inset-top)+0.6rem)] md:hidden">
        <div className="text-[19px] font-bold tracking-[-0.03em]">
          josh<span className="text-gold">.</span>hq
        </div>
        <div className="flex items-center gap-2">
          <Actions onAlerts={onAlerts} onFaceId={onFaceId} onSignOut={onSignOut} wide={false} />
        </div>
      </div>

      {/* phone: the tab bar pinned to the bottom, above the home bar */}
      <nav aria-label="Dashboard sections" className="glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.06] pb-[calc(env(safe-area-inset-bottom)+0.35rem)] pl-[calc(env(safe-area-inset-left)+0.5rem)] pr-[calc(env(safe-area-inset-right)+0.5rem)] pt-1.5 md:hidden">
        <div ref={tabList} className="relative grid grid-cols-6">
          <span ref={tabPill} aria-hidden="true" className="absolute left-0 top-0 rounded-[14px] bg-white/[0.07]" />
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
                onClick={() => onPick(view)}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-300 ${on ? 'text-ink' : 'text-ink-soft'}`}
              >
                <span className="relative grid place-items-center">
                  <Icon size={20} strokeWidth={on ? 2 : 1.7} className={on ? 'text-gold' : ''} aria-hidden="true" />
                  {/* count of new things on this page */}
                  {!!badges?.[view] && !on && (
                    <span aria-label={`${badges[view]} new`} className="absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold leading-4 text-black">{badges[view]}</span>
                  )}
                </span>
                <span>{short[view]}</span>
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
