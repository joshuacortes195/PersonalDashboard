import { useRef } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { gsap, SplitText, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { useReady } from '../lib/ready'
import { IconSwap } from '../ui'
import { useNow } from '../hooks/useNow'
import { greeting } from '../lib/format'
import SyncStatus from './SyncStrip'
import type { SyncState } from '../data/types'

type Props = {
  name: string
  isSample: boolean
  hidden: boolean
  onToggleHidden: () => void
  sync: SyncState[]
}

// the greeting up top, with the date, a live clock and the button that shows or hides dollar amounts
export default function Header({ name, isSample, hidden, onToggleHidden, sync }: Props) {
  const root = useRef<HTMLElement>(null)
  const ready = useReady()
  const now = useNow()
  const date = new Date(now)
  const hello = `${greeting(date)}, ${name}.`

  // the greeting words rise out of a blur one after another, like the portfolio hero
  useGSAP(
    () => {
      if (!ready || reducedMotion()) return
      const split = SplitText.create('h1', { type: 'words' })
      gsap.from(split.words, { yPercent: 40, opacity: 0, filter: 'blur(8px)', duration: 0.6, ease: EASE, stagger: 0.07 })
      gsap.from('[data-fade]', { opacity: 0, y: 10, duration: 0.5, ease: EASE, delay: 0.2 })
      return () => split.revert()
    },
    { scope: root, dependencies: [ready, hello] },
  )

  const Icon = hidden ? Eye : EyeOff
  return (
    <header ref={root} className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {/* the date sits over the greeting on the phone, where the clock column is hidden */}
        <div data-fade className="mb-1 font-mono text-xs text-ink-soft sm:hidden">
          {date.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}{isSample && <span className="text-gold"> · sample data</span>}
        </div>
        <h1 key={hello} className={`m-0 text-[clamp(28px,4vw,40px)] font-bold leading-tight tracking-[-0.02em] ${ready ? '' : 'opacity-0'}`}>{hello}</h1>
      </div>
      <div data-fade className="flex items-center gap-2.5">
        <div className="hidden text-right font-mono text-[13px] text-ink-soft sm:block">
          {date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · {date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          {isSample && <div className="text-gold">sample data</div>}
        </div>
        <SyncStatus sync={sync} />
        <button
          type="button"
          onClick={onToggleHidden}
          aria-pressed={!hidden}
          aria-label={hidden ? 'Show dollar amounts' : 'Hide dollar amounts'}
          className="grid size-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-ink-soft transition-colors hover:text-ink"
        >
          {/* the eye and the eye with a line cross fade when it flips */}
          <IconSwap swapKey={hidden ? 'hidden' : 'shown'}>
            <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
          </IconSwap>
        </button>
      </div>
    </header>
  )
}
