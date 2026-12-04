import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'
import { useReady } from '../../lib/ready'

type Props = {
  className?: string
  style?: React.CSSProperties
  delay?: number
}

// a bar that grows in from the left once the dashboard is showing
export default function GrowBar({ className, style, delay = 0 }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const ready = useReady()

  useGSAP(
    () => {
      if (!el.current) return
      if (reducedMotion()) return void gsap.set(el.current, { scaleX: 1 })
      if (!ready) return void gsap.set(el.current, { scaleX: 0 })
      gsap.fromTo(el.current, { scaleX: 0 }, { scaleX: 1, duration: 1.1, delay, ease: EASE })
    },
    { dependencies: [ready] },
  )

  return <div ref={el} className={`origin-left ${className ?? ''}`} style={style} />
}
