import { useLayoutEffect, useRef } from 'react'
import { walkIn, type Arrival } from '../lib/arrival'
import SplashStage from './SplashStage'

type Props = {
  // unlock and quick start right after face id, where the lock screen left off. full on a first open with nothing to unlock
  how: Arrival
  // the lights come on, so the tiles can rise
  onLights: () => void
  // it's gone and the page has everything
  onDone: () => void
}

// the walk in. it only sits on top as decoration: the real page is already there under it and takes every tap
export default function Reveal({ how, onLights, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!root.current) return
    // being taken off the page isn't the same as finishing, so nothing is reported then
    let here = true
    const stop = walkIn(root.current, how, () => here && onLights(), () => here && onDone())
    return () => {
      here = false
      stop()
    }
  }, [how, onLights, onDone])
  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-50" aria-hidden="true">
      <SplashStage ring="done" status={how === 'full' ? '' : 'Welcome back'} bare={how === 'full'} />
    </div>
  )
}
