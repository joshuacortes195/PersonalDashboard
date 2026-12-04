import { useRef } from 'react'
import { gsap, SplitText, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { useReady } from '../lib/ready'
import { useNow } from '../hooks/useNow'
import { greeting } from '../lib/format'

type Props = {
  name: string
  location: string
  tempF: number
  isSample: boolean
}

// the greeting up top, with a live clock and the weather on the right
export default function Header({ name, location, tempF, isSample }: Props) {
  const root = useRef<HTMLElement>(null)
  const ready = useReady()
  const now = useNow()
  const hello = `${greeting(new Date(now))}, ${name}.`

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

  return (
    <header ref={root} className="flex flex-wrap items-end justify-between gap-3">
      <h1 key={hello} className={`m-0 text-[clamp(28px,4vw,40px)] font-bold leading-tight ${ready ? '' : 'opacity-0'}`}>{hello}</h1>
      <div data-fade className="text-right font-mono text-[13px] text-ink-soft">
        {new Date(now).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })} · {location} {tempF}°
        {isSample && <div className="text-gold">sample data</div>}
      </div>
    </header>
  )
}
