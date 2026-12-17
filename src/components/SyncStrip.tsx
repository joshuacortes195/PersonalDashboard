import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { SyncState } from '../data/types'
import { useNow } from '../hooks/useNow'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { FocusStage } from '../ui'

// how long each sync can go before it counts as stale, in minutes
const STALE_AFTER: Record<string, number> = {
  jobs: 60, calendar: 60, canvas: 180, markets: 60 * 24, digest: 60 * 24, brokerage: 60 * 26, signals: 60 * 24 * 4, learn: 60 * 24 * 4, bot: 60 * 24 * 4, 'bot-milestones': 60 * 24 * 4, retrain: 60 * 24 * 9,
}

// "5m ago", "3h ago", "2d ago"
function ago(iso: string, now: number) {
  const m = Math.round((now - new Date(iso).getTime()) / 60000)
  if (m < 60) return `${m}m ago`
  if (m < 60 * 24) return `${Math.round(m / 60)}h ago`
  return `${Math.round(m / 1440)}d ago`
}

type Row = SyncState & { bad: boolean; stale: boolean }

// the sheet that lists every source, problems first with what went wrong spelled out
function SyncSheet({ rows, now, onClose }: { rows: Row[]; now: number; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

  // slides up from the bottom on the phone, drops in on a laptop
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from(panel.current, { y: 40, opacity: 0, duration: 0.45, ease: EASE })
  })

  // escape closes it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // drawn straight into the page body so no tile can sit on top of it
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Sync status">
      {/* dims and blurs the page behind the sheet, the sheet itself stays sharp */}
      <FocusStage target={null} active />
      {/* the dimmed page behind, tapping it closes the sheet */}
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-transparent" />
      <div
        ref={panel}
        className="absolute inset-x-0 bottom-0 flex max-h-[75vh] flex-col gap-3 overflow-y-auto rounded-t-[28px] border border-b-0 border-white/10 bg-[rgb(10_13_22/0.94)] px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-4 backdrop-blur-xl md:bottom-auto md:left-auto md:right-8 md:top-24 md:w-[380px] md:rounded-[24px] md:border-b md:pb-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-base font-semibold">Sync status</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full text-ink-soft hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {rows.map(s => (
            <li key={s.source} className={`rounded-[14px] px-3.5 py-2.5 ${s.bad ? 'bg-coral/10' : 'bg-white/[0.04]'}`}>
              {/* the source, a dot for how it's doing, and when it last ran */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[14px] font-semibold capitalize">
                  <span aria-hidden="true" className={`size-2 rounded-full ${s.bad ? 'bg-coral' : 'bg-up'}`} />
                  {s.source}
                </span>
                <span className="font-mono text-xs text-ink-soft">{ago(s.ranAt, now)}</span>
              </div>
              {/* why it needs a look, in words */}
              {s.bad && (
                <p className="m-0 mt-1 text-[13px] leading-snug text-[#FF9A8D]">
                  {!s.ok ? (s.message ?? 'The last run failed.') : 'Hasn’t run as often as it should.'}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  )
}

// one small breathing dot that says whether every source is in sync, tap it for the full list
export default function SyncStatus({ sync }: { sync: SyncState[] }) {
  // checked once a minute so stale labels update on their own
  const now = useNow(60_000)
  const [open, setOpen] = useState(false)
  if (!sync.length) return null

  // works out which sources failed or went quiet, and puts those first
  const rows: Row[] = [...sync]
    .sort((a, b) => a.source.localeCompare(b.source))
    .map(s => {
      const stale = (now - new Date(s.ranAt).getTime()) / 60000 > (STALE_AFTER[s.source] ?? 120)
      return { ...s, stale, bad: !s.ok || stale }
    })
    .sort((a, b) => Number(b.bad) - Number(a.bad))
  const bad = rows.filter(r => r.bad)
  const newest = rows.reduce((a, b) => (a.ranAt > b.ranAt ? a : b))

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 font-mono text-xs text-ink-soft transition-colors hover:text-ink"
      >
        <span aria-hidden="true" className={`breathe size-2 rounded-full ${bad.length ? 'bg-coral' : 'bg-up'}`} />
        {bad.length ? `${bad.length} need${bad.length === 1 ? 's' : ''} a look` : `synced ${ago(newest.ranAt, now)}`}
      </button>
      {open && <SyncSheet rows={rows} now={now} onClose={() => setOpen(false)} />}
    </>
  )
}
