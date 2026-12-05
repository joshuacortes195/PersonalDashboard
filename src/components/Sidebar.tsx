import { useRef } from 'react'
import { Activity, Bell, BriefcaseBusiness, ScanFace, Cpu, GraduationCap, LayoutGrid, LineChart, LogOut } from 'lucide-react'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { VIEWS, type View } from '../views'

// an icon for each page in the menu
const icons: Record<View, typeof LayoutGrid> = {
  Overview: LayoutGrid,
  Jobs: BriefcaseBusiness,
  Markets: LineChart,
  'AI desk': Cpu,
  School: GraduationCap,
  Activity: Activity,
}

type Props = {
  active: View
  onPick: (view: View) => void
  // only passed in when signed in to the real database
  onAlerts?: () => void
  // only passed in while this device doesn't have face id yet
  onFaceId?: () => void
  onSignOut?: () => void
  note?: string | null
}

// the menu down the left side, turns into a scrolling row up top on small screens
// on the phone app it starts below the clock and notch so it can be tapped
export default function Sidebar({ active, onPick, onAlerts, onFaceId, onSignOut, note }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const pill = useRef<HTMLSpanElement>(null)

  // slides the highlight behind whichever page is open
  useGSAP(
    () => {
      const btn = list.current?.querySelector<HTMLElement>(`[data-view="${active}"]`)
      if (!btn || !pill.current) return
      const to = { x: btn.offsetLeft, y: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight }
      if (reducedMotion()) gsap.set(pill.current, to)
      else gsap.to(pill.current, { ...to, duration: 0.45, ease: EASE })
    },
    { dependencies: [active] },
  )

  return (
    <nav
      aria-label="Dashboard sections"
      className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-line px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] md:sticky md:top-0 md:h-screen md:w-[220px] md:flex-col md:items-stretch md:gap-1 md:overflow-visible md:border-b-0 md:border-r md:px-3.5 md:py-7"
    >
      <div className="shrink-0 px-3 text-[19px] font-bold md:pb-5">
        josh<span className="text-gold">.</span>hq
      </div>
      <div ref={list} className="relative flex gap-1 md:flex-col">
        <span ref={pill} aria-hidden="true" className="absolute left-0 top-0 rounded-[10px] bg-mute" />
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
              className={`relative flex min-h-11 shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-left text-sm font-medium transition-colors duration-300 ${on ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
            >
              <Icon size={16} strokeWidth={1.8} className={on ? 'text-gold' : ''} aria-hidden="true" />
              {view}
            </button>
          )
        })}
      </div>
      {/* face id, alerts and sign out sit at the bottom of the menu */}
      {(onAlerts || onFaceId || onSignOut) && (
        <div className="flex shrink-0 gap-1 md:mt-auto md:flex-col">
          {/* sets up face id unlock on this device, shows a label on the phone too so it's easy to find */}
          {onFaceId && (
            <button type="button" onClick={onFaceId} className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-sm text-gold transition-colors hover:text-ink">
              <ScanFace size={16} strokeWidth={1.8} aria-hidden="true" />
              Face ID
            </button>
          )}
          {onAlerts && (
            <button type="button" onClick={onAlerts} className="flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm text-ink-soft transition-colors hover:text-ink">
              <Bell size={16} strokeWidth={1.8} aria-hidden="true" />
              <span className="hidden md:inline">Alerts on this device</span>
            </button>
          )}
          {onSignOut && (
            <button type="button" onClick={onSignOut} className="flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm text-ink-soft transition-colors hover:text-ink">
              <LogOut size={16} strokeWidth={1.8} aria-hidden="true" />
              <span className="hidden md:inline">Sign out</span>
            </button>
          )}
          {/* what happened after tapping the bell, floats at the bottom on a phone and sits in the menu on a laptop */}
          {note && (
            <p className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-50 m-0 rounded-[10px] border border-line bg-card px-4 py-3 text-sm text-ink md:static md:border-0 md:bg-transparent md:px-3 md:py-0 md:text-xs md:text-ink-soft" role="status">
              {note}
            </p>
          )}
        </div>
      )}
    </nav>
  )
}
