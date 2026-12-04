import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'
import { useReady } from '../../lib/ready'

type Props = {
  className?: string
  style?: React.CSSProperties
  delay?: number
  // grows from the left by default, or up from the bottom for column charts
  axis?: 'x' | 'y'
}

// a bar that grows in from the left once the dashboard is showing
export default function GrowBar({ className, style, delay = 0, axis = 'x' }: Props) {
  const prop = axis === 'x' ? 'scaleX' : 'scaleY'
  const el = useRef<HTMLDivElement>(null)
  const ready = useReady()

  useGSAP(
    () => {
      if (!el.current) return
      if (reducedMotion()) return void gsap.set(el.current, { [prop]: 1 })
      if (!ready) return void gsap.set(el.current, { [prop]: 0 })
      gsap.fromTo(el.current, { [prop]: 0 }, { [prop]: 1, duration: 1.1, delay, ease: EASE })
    },
    { dependencies: [ready, prop] },
  )

  return <div ref={el} className={`${axis === 'x' ? 'origin-left' : 'origin-bottom'} ${className ?? ''}`} style={style} />
}
