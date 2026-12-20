import { useEffect, useRef } from 'react'
import { swipeTarget } from '../lib/swipe-pages'
import type { View } from '../views'

// swipe sideways on the phone to move between pages in tab bar order
export function useSwipePages(view: View, pick: (v: View) => void) {
  // latest values, so the listeners don't get rebuilt on every page change
  const now = useRef({ view, pick })
  useEffect(() => {
    now.current = { view, pick }
  })

  useEffect(() => {
    let start: { x: number; y: number } | null = null

    // starts tracking a one finger touch, unless it's in a sheet, a field or something that scrolls sideways
    const onStart = (e: TouchEvent) => {
      const target = e.target as Element | null
      let el: Element | null = target
      while (el && el !== document.body) {
        if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) {
          start = null
          return
        }
        el = el.parentElement
      }
      if (e.touches.length !== 1 || target?.closest('[role="dialog"], input, textarea')) {
        start = null
        return
      }
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }
    // on release, a clear sideways swipe changes the page
    const onEnd = (e: TouchEvent) => {
      if (!start) return
      const t = e.changedTouches[0]
      const to = swipeTarget(now.current.view, t.clientX - start.x, t.clientY - start.y)
      start = null
      if (to) now.current.pick(to)
    }
    const cancel = () => {
      start = null
    }

    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    window.addEventListener('touchcancel', cancel)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', cancel)
    }
  }, [])
}
