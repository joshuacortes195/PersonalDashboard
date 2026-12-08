import type { SyncState } from './types'

// which sync feeds each tile, tiles that update live or mix sources are left out
const FEEDS: Record<string, string> = {
  applications: 'jobs', postings: 'jobs', review: 'jobs', changes: 'jobs', interview: 'jobs',
  school: 'canvas',
  portfolio: 'brokerage', holdings: 'brokerage',
  news: 'markets',
  ai: 'bot', bot: 'bot',
}

// how many hours a source can go quiet before its tile gets a hint
const QUIET_HOURS: Record<string, number> = { jobs: 24, canvas: 24, brokerage: 36, markets: 36, bot: 96 }

// "updated 5 hours ago" when the tile's source has gone quiet too long, otherwise null
export function staleLine(sync: SyncState[], tile: string, now: number): string | null {
  const source = FEEDS[tile]
  const row = sync.find(s => s.source === source)
  if (!row) return null
  const hours = (now - new Date(row.ranAt).getTime()) / 3600_000
  if (!Number.isFinite(hours) || hours < QUIET_HOURS[source]) return null
  if (hours < 48) return `updated ${Math.round(hours)} hours ago`
  return `updated ${Math.floor(hours / 24)} days ago`
}
