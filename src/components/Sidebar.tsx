import { useRef } from 'react'
import { BriefcaseBusiness, Cpu, GraduationCap, LayoutGrid, LineChart, Server } from 'lucide-react'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { VIEWS, type View } from '../views'

// an icon for each page in the menu
const icons: Record<View, typeof LayoutGrid> = {
  Overview: LayoutGrid,
  Jobs: BriefcaseBusiness,
  Markets: LineChart,
  'AI desk': Cpu,
  School: GraduationCap,
  Servers: Server,
}

type Props = {
  active: View
  onPick: (view: View) => void
}

// the menu down the left side, turns into a scrolling row up top on small screens
export default function Sidebar({ active, onPick }: Props) {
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
      className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-line px-4 py-3 md:sticky md:top-0 md:h-screen md:w-[220px] md:flex-col md:items-stretch md:gap-1 md:overflow-visible md:border-b-0 md:border-r md:px-3.5 md:py-7"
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
    </nav>
  )
}
