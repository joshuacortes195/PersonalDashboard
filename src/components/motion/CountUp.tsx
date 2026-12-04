import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'
import { useReady } from '../../lib/ready'

type Props = {
  value: number
  format: (n: number) => string
  delay?: number
  className?: string
}

// a number that counts up from zero when the dashboard appears, and glides to new values after that
export default function CountUp({ value, format, delay = 0, className }: Props) {
  const el = useRef<HTMLSpanElement>(null)
  // the number currently on screen, so the next tween starts from it
  const shown = useRef(0)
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
      gsap.to(counter, { n: value, duration: 1.4, delay, ease: EASE, onUpdate: () => paint(counter.n) })
    },
    { dependencies: [ready, value] },
  )

  return <span ref={el} className={className}>{format(0)}</span>
}
