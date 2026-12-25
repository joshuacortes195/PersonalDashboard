import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { Pick } from '../../data/types'
import { FocusStage } from '../../ui'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'

// the small sheet for one bot pick: its rank, sector, status and the reasons the ranker gave
export default function PickSheet({ pick, onClose }: { pick: Pick; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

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
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Why ${pick.ticker} was picked`}>
      <FocusStage target={null} active />
      {/* the dimmed page behind, tapping it closes the sheet */}
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-transparent" />
      <div
        ref={panel}
        className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-[rgb(10_13_22/0.95)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[14vh] md:w-[480px] md:-translate-x-1/2 md:rounded-[24px] md:border-b"
      >
        {/* ticker with the close button */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <p className="eyebrow m-0">{pick.ticker} · rank #{pick.rank}</p>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {/* sector, whether it's new this week, then the reasons, with room for the home bar */}
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:pb-6">
          <p className="m-0 text-[13px] text-ink-soft">
            {pick.sector ?? 'Sector unknown'} · {pick.status === 'new' ? 'new this week' : 'kept from last week'}
          </p>
          {pick.reasons.length ? (
            <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0 text-[14px] leading-snug">
              {pick.reasons.map(r => <li key={r}>{r}</li>)}
            </ul>
          ) : (
            <p className="m-0 mt-3 text-[14px]">Kept from last week, still near the top.</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
