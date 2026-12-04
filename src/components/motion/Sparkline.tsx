import { useMemo, useRef } from 'react'
import { gsap, useGSAP, reducedMotion } from '../../lib/motion'
import { useReady } from '../../lib/ready'

type Props = {
  values: number[]
  color: string
  className?: string
  delay?: number
}

const W = 300
const H = 70

// a little line chart that draws itself in from left to right
export default function Sparkline({ values, color, className, delay = 0 }: Props) {
  const line = useRef<SVGPolylineElement>(null)
  const ready = useReady()

  // turns the numbers into points that fill the box, with a bit of room top and bottom
  const points = useMemo(() => {
    const lo = Math.min(...values)
    const hi = Math.max(...values)
    const span = hi - lo || 1
    return values
      .map((v, i) => `${(i / (values.length - 1)) * W},${H - 6 - ((v - lo) / span) * (H - 12)}`)
      .join(' ')
  }, [values])

  // hides the line by pushing its dash off the end, then slides it back in
  useGSAP(
    () => {
      const el = line.current
      if (!el) return
      const length = el.getTotalLength()
      if (reducedMotion()) return void gsap.set(el, { strokeDasharray: 'none' })
      gsap.set(el, { strokeDasharray: length, strokeDashoffset: length })
      if (ready) gsap.to(el, { strokeDashoffset: 0, duration: 1.8, delay, ease: 'power2.out' })
    },
    { dependencies: [ready, points] },
  )

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className} aria-hidden="true">
      <polyline ref={line} points={points} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
