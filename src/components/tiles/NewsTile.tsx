import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ExternalLink, Newspaper, X } from 'lucide-react'
import Tile from '../Tile'
import type { Headline } from '../../data/types'
import EmptyNote from '../EmptyNote'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'

// a dot for the mood of each headline
const mood = (s: number | null) => (s == null || s === 0 ? 'var(--ink-soft)' : s > 0 ? 'var(--up)' : 'var(--down)')

// "5m ago", "3h ago", "2d ago" for when a story came out
function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (!Number.isFinite(m)) return ''
  if (m < 60) return `${m}m ago`
  if (m < 1440) return `${Math.round(m / 60)}h ago`
  return `${Math.round(m / 1440)}d ago`
}

// the small sheet for one headline: source, time, summary, and the link one tap further
function HeadlineSheet({ item, onClose }: { item: Headline; onClose: () => void }) {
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

  const when = ago(item.publishedAt)
  const meta = [item.source, when].filter(Boolean).join(' · ')

  // drawn straight into the page body so no tile can sit on top of it
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={item.headline}>
      {/* the dimmed page behind, tapping it closes the sheet */}
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/55" />
      <div
        ref={panel}
        className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-[rgb(10_13_22/0.95)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[14vh] md:w-[520px] md:-translate-x-1/2 md:rounded-[24px] md:border-b"
      >
        {/* ticker and source row, with the close button */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <p className="eyebrow m-0 flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: mood(item.sentiment) }} aria-hidden="true" />
            {item.ticker}{meta ? ` · ${meta}` : ''}
          </p>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {/* the headline and its summary, with room for the home bar at the bottom */}
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:pb-6">
          <h2 className="m-0 text-[17px] font-semibold leading-snug">{item.headline}</h2>
          <p className="m-0 mt-3 text-[14px] leading-relaxed text-[#B9C3D3]">{item.summary ?? 'No summary for this one.'}</p>
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 text-[14px] text-blue-soft no-underline hover:underline">
              Read the story <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

// the latest headlines about the stocks i hold or watch
export default function NewsTile({ news }: { news: Headline[] }) {
  const [open, setOpen] = useState<Headline | null>(null)
  return (
    <Tile cols={2} label="Headlines" aside="finnhub">
      {news.length ? (
        <ul className="relative m-0 flex list-none flex-col p-0">
          {news.slice(0, 7).map(n => (
            <li key={n.id} className="border-t border-line">
              {/* a tap opens the sheet, the link to the story lives inside it */}
              <button type="button" onClick={() => setOpen(n)} className="flex min-h-11 w-full cursor-pointer items-start gap-3 border-0 bg-transparent p-0 py-2.5 text-left font-[inherit] text-ink hover:text-blue-soft">
                <span className="mt-[7px] size-2 shrink-0 rounded-full" style={{ background: mood(n.sentiment) }} aria-hidden="true" />
                <span className="w-12 shrink-0 font-mono text-xs text-ink-soft">{n.ticker}</span>
                {/* long headlines stop at three lines so one story never takes over the phone */}
                <span className="line-clamp-3 min-w-0 flex-1 break-words">{n.headline}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote icon={Newspaper}>No headlines yet.</EmptyNote>
      )}
      {open && <HeadlineSheet item={open} onClose={() => setOpen(null)} />}
    </Tile>
  )
}
