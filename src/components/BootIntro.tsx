import { useEffect, useRef } from 'react'
import { gsap, useGSAP, reducedMotion } from '../lib/motion'

// the lines that type out while the dashboard loads
const LINES = ['> booting josh.hq', '> syncing gmail, trackers, quotes', '> ready']

// remembers that the boot screen already played this session, so reloads skip it
const SEEN_KEY = 'hq-booted'
function alreadySeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}
function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // storage can be blocked, the intro just plays again next time
  }
}

// a short terminal style boot screen that types itself out, then fades away
export default function BootIntro({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  // skips straight to the dashboard on a repeat visit or with reduced motion
  const skip = alreadySeen() || reducedMotion()
  useEffect(() => {
    if (skip) onDone()
  }, [skip, onDone])

  // types each line one letter at a time, then fades the whole screen out
  useGSAP(
    () => {
      if (skip || !root.current) return
      const lines = root.current.querySelectorAll<HTMLElement>('[data-line]')
      const timeline = gsap.timeline({
        onComplete: () => {
          markSeen()
          onDone()
        },
      })
      lines.forEach((line, i) => {
        const text = LINES[i]
        const typed = { n: 0 }
        timeline.to(typed, {
          n: text.length,
          duration: 0.35,
          ease: 'none',
          onUpdate: () => {
            line.textContent = text.slice(0, Math.round(typed.n))
          },
        })
      })
      timeline.to(root.current, { opacity: 0, duration: 0.45, ease: 'power2.in' }, '+=0.25')
      tl.current = timeline
    },
    { scope: root },
  )

  // any key or click jumps to the end
  useEffect(() => {
    if (skip) return
    const finish = () => tl.current?.progress(1)
    window.addEventListener('keydown', finish)
    window.addEventListener('pointerdown', finish)
    return () => {
      window.removeEventListener('keydown', finish)
      window.removeEventListener('pointerdown', finish)
    }
  }, [skip])

  if (skip) return null

  return (
    <div
      ref={root}
      role="status"
      aria-label="Loading dashboard"
      className="fixed inset-0 z-50 flex flex-col justify-center gap-1.5 bg-paper px-[12%] font-mono text-sm text-ink-soft"
    >
      {LINES.map((_, i) => (
        <div key={i} data-line className={i === LINES.length - 1 ? 'text-gold' : ''} />
      ))}
      <span className="blink mt-1 h-4 w-2 bg-gold" aria-hidden="true" />
    </div>
  )
}
