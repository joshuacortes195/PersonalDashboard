import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import Ambient from './Ambient'
import SplashStage from './SplashStage'

type Props = {
  // true right after unlocking, the logo is already on screen so it skips putting itself together
  fromLock: boolean
  // the dashboard data is in, so it's worth revealing
  dataReady: boolean
  // called as the logo starts dissolving, so the tiles rise in underneath it
  onReveal: () => void
  // called once it's fully gone
  onDone: () => void
}

// the opening: the logo (straight from the lock screen, or assembling itself in sample mode) holds for a beat,
// then lifts and melts away while the dashboard rises up behind it
export default function Reveal({ fromLock, dataReady, onReveal, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [assembled, setAssembled] = useState(fromLock)
  const started = useRef(false)

  // with reduced motion there's nothing to watch, it gets out of the way at once
  const skip = reducedMotion()
  useEffect(() => {
    if (!skip) return
    onReveal()
    onDone()
  }, [skip, onReveal, onDone])

  // sample mode and fresh loads: the letters rise out of a blur and the gold dot pops in
  useGSAP(
    () => {
      if (skip || fromLock) return
      gsap.set('[data-under]', { opacity: 0 })
      gsap
        .timeline({ onComplete: () => setAssembled(true) })
        .from('[data-letter]', { yPercent: 70, opacity: 0, filter: 'blur(10px)', duration: 0.7, ease: EASE, stagger: 0.05 })
        .from('[data-dot]', { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(3)' }, '-=0.35')
    },
    { scope: root },
  )

  // once the logo is up and the data has landed: a short hold, then the whole stage lifts away
  useGSAP(
    () => {
      if (skip || !assembled || !dataReady || started.current || !root.current) return
      started.current = true
      gsap
        .timeline({ delay: fromLock ? 0.45 : 0.25, onComplete: onDone })
        .add(onReveal)
        .to('[data-under]', { opacity: 0, y: 12, filter: 'blur(6px)', duration: 0.4, ease: 'power2.in' }, 0)
        .to('[data-logo]', { scale: 1.12, y: -24, opacity: 0, filter: 'blur(16px)', duration: 0.85, ease: 'power3.inOut' }, 0.05)
        .to(root.current, { opacity: 0, duration: 0.7, ease: 'power2.inOut' }, 0.3)
    },
    { scope: root, dependencies: [assembled, dataReady] },
  )

  if (skip) return null
  return (
    <div ref={root} className="fixed inset-0 z-50" aria-hidden="true">
      <Ambient />
      <SplashStage ring="done" status={fromLock ? 'Welcome back' : ''} />
    </div>
  )
}
