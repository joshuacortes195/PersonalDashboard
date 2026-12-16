import { useEffect, useRef, useState } from 'react'

// how far i have to drag (in px) before letting go refreshes
export const PULL_AT = 70
// the most the indicator follows the finger
const PULL_MAX = 110

// pull down from the top of the page to reload, like other iphone apps do
export function usePullToRefresh(onRefresh: () => Promise<unknown>) {
  const [pull, setPull] = useState(0)
  const [busy, setBusy] = useState(false)
  // true for a couple of seconds after a pull that loaded fine
  const [fresh, setFresh] = useState(false)
  const freshTimer = useRef<number>(0)

  useEffect(() => {
    // only touch screens get this, a mouse never fires these events
    let startY: number | null = null
    let dist = 0
    let working = false

    // starts tracking only when the page is at the very top and no sheet is open
    const onStart = (e: TouchEvent) => {
      const target = e.target as Element | null
      if (working || window.scrollY > 0 || e.touches.length !== 1 || target?.closest('[role="dialog"], input, textarea')) return
      startY = e.touches[0].clientY
      dist = 0
    }
    // follows the finger, with some resistance so it feels springy
    const onMove = (e: TouchEvent) => {
      if (startY === null) return
      const dy = e.touches[0].clientY - startY
      if (dy <= 0 || window.scrollY > 0) {
        dist = 0
        setPull(0)
        return
      }
      dist = Math.min(PULL_MAX, dy * 0.5)
      setPull(dist)
    }
    // on release it reloads if it was pulled far enough, and shows the spinner until the data is back
    const onEnd = () => {
      if (startY === null) return
      startY = null
      const hit = dist >= PULL_AT
      dist = 0
      setPull(0)
      if (!hit) return
      working = true
      setBusy(true)
      const done = (ok?: unknown) => {
        working = false
        setBusy(false)
        // flash the 'updated just now' note unless the reload failed
        if (ok === false) return
        setFresh(true)
        window.clearTimeout(freshTimer.current)
        freshTimer.current = window.setTimeout(() => setFresh(false), 2200)
      }
      onRefresh().then(done, () => done(false))
    }

    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', onEnd)
    window.addEventListener('touchcancel', onEnd)
    return () => {
      window.clearTimeout(freshTimer.current)
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onEnd)
    }
  }, [onRefresh])

  return { pull, busy, fresh }
}
