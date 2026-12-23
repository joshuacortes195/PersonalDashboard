import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'
import { useReady } from '../../lib/ready'

type Props = {
  value: number
  format: (n: number) => string
  delay?: number
  className?: string
}

// a number that counts up as its tile lands, quick enough that it never holds the real number back, and glides to new values after that
export default function CountUp({ value, format, delay = 0, className }: Props) {
  const el = useRef<HTMLSpanElement>(null)
  // the number currently on screen, so the next tween starts from it
  const shown = useRef(0)
  // true once the real number has been on screen
  const landed = useRef(false)
  const ready = useReady()

  useGSAP(
    () => {
      const node = el.current
      if (!node) return
      // writes a number straight into the span without a react render
      const paint = (n: number) => {
        shown.current = n
        node.textContent = format(n)
      }
      if (!ready) return paint(0)
      if (reducedMotion()) return paint(value)
      const counter = { n: shown.current }
      const first = !landed.current
      gsap.to(counter, { n: value, duration: first ? 0.4 : 1.4, delay: first ? 0 : delay, ease: EASE, onUpdate: () => paint(counter.n), onComplete: () => void (landed.current = true) })
    },
    { dependencies: [ready, value] },
  )

  return <span ref={el} className={className}>{format(0)}</span>
}
