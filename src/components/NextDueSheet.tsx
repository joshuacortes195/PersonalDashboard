import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ExternalLink, X } from 'lucide-react'
import AppLink from './AppLink'
import { FocusStage } from '../ui'
import { dueTarget } from '../lib/apps'
import { countdown } from '../lib/format'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import type { Assignment, Deadline } from '../data/types'

// a date like "Sun, Dec 6 · 11:59 PM"
const when = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
}

// the small sheet for the next thing due: what it is, where it's from, when, and a link to open it
export default function NextDueSheet({ item, assignments, now, onClose }: { item: Deadline; assignments: Assignment[]; now: number; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const to = dueTarget(item, assignments)
  const from = item.kind === 'school' ? item.course : [item.company, item.role].filter(Boolean).join(' · ') || null

  // slides in when it opens
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from(panel.current, { y: 40, opacity: 0, duration: 0.4, ease: EASE })
  })

  // escape closes it, and the page behind stops scrolling while it's open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = before
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // drawn straight into the page body so no tile can sit on top of it
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${item.name} due`}>
      <FocusStage target={null} active />
      {/* the dimmed page behind, tapping it closes the sheet */}
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-transparent" />
      <div
        ref={panel}
        className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-[rgb(10_13_22/0.95)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[14vh] md:w-[520px] md:-translate-x-1/2 md:rounded-[24px] md:border-b"
      >
        {/* kind of item with the close button */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <p className="eyebrow m-0">{item.title} · {countdown(item.dueAt, now)}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {/* name, time, and where it's from, with room for the home bar at the bottom */}
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:pb-6">
          <p className="m-0 text-[22px] font-bold leading-tight">{item.name}</p>
          <p className="m-0 mt-2 font-mono text-[15px] font-semibold text-blue-soft">{when(item.dueAt)}</p>
          {from && <p className="m-0 mt-1 text-[13px] text-ink-soft">{from}</p>}
          {item.resume && <p className="m-0 mt-1 text-[13px] text-ink-soft">Resume: {item.resume}</p>}
          {to && (
            <AppLink to={to} label={`Open in ${to.name}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[14px] text-blue-soft no-underline hover:underline">
              Open in {to.name} <ExternalLink size={14} aria-hidden="true" />
            </AppLink>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
