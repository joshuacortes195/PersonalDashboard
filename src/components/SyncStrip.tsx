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

// a thin line at the bottom showing when each source last synced, red when one failed or went stale
export default function SyncStrip({ sync }: { sync: SyncState[] }) {
  // checked once a minute so stale labels update on their own
  const now = useNow(60_000)
  if (!sync.length) return null
  return (
    <footer className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 font-mono text-xs text-ink-soft">
      {[...sync].sort((a, b) => a.source.localeCompare(b.source)).map(s => {
        const stale = (now - new Date(s.ranAt).getTime()) / 60000 > (STALE_AFTER[s.source] ?? 120)
        const bad = !s.ok || stale
        return (
          <span key={s.source} title={s.message ?? undefined} className={bad ? 'text-down' : ''}>
            {bad ? '●' : '○'} {s.source} {ago(s.ranAt, now)}
          </span>
        )
      })}
    </footer>
  )
}
