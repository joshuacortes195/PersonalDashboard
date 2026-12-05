import { useState } from 'react'
import type { SyncState } from '../data/types'
import { useNow } from '../hooks/useNow'

// how long each sync can go before it counts as stale, in minutes
const STALE_AFTER: Record<string, number> = {
  jobs: 60, calendar: 60, canvas: 180, markets: 60 * 24, digest: 60 * 24, brokerage: 60 * 26, signals: 60 * 24 * 4, learn: 60 * 24 * 4, bot: 60 * 24 * 4, retrain: 60 * 24 * 9,
}

// "5m ago", "3h ago", "2d ago"
function ago(iso: string, now: number) {
  const m = Math.round((now - new Date(iso).getTime()) / 60000)
  if (m < 60) return `${m}m ago`
  if (m < 60 * 24) return `${Math.round(m / 60)}h ago`
  return `${Math.round(m / 1440)}d ago`
}

// one small breathing dot that says whether every source is in sync, tap it for the list
export default function SyncStatus({ sync }: { sync: SyncState[] }) {
  // checked once a minute so stale labels update on their own
  const now = useNow(60_000)
  const [open, setOpen] = useState(false)
  if (!sync.length) return null

  const rows = [...sync]
    .sort((a, b) => a.source.localeCompare(b.source))
    .map(s => ({ ...s, bad: !s.ok || (now - new Date(s.ranAt).getTime()) / 60000 > (STALE_AFTER[s.source] ?? 120) }))
  const bad = rows.filter(r => r.bad)
  const newest = rows.reduce((a, b) => (a.ranAt > b.ranAt ? a : b))

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex min-h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 font-mono text-xs text-ink-soft transition-colors hover:text-ink"
      >
        <span aria-hidden="true" className={`breathe size-2 rounded-full ${bad.length ? 'bg-coral' : 'bg-up'}`} />
        {bad.length ? `${bad.length} need a look` : `synced ${ago(newest.ranAt, now)}`}
      </button>
      {/* every source with when it last ran, problems first */}
      {open && (
        <ul className="glass-bar absolute right-0 top-11 z-30 m-0 flex w-64 list-none flex-col gap-1.5 rounded-[16px] border border-white/10 p-3 font-mono text-xs text-ink-soft">
          {[...bad, ...rows.filter(r => !r.bad)].map(s => (
            <li key={s.source} className="flex items-center justify-between gap-3" title={s.message ?? undefined}>
              <span className={s.bad ? 'text-coral' : ''}>{s.bad ? '●' : '○'} {s.source}</span>
              <span>{ago(s.ranAt, now)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
