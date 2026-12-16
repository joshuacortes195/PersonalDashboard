import type { JobChange } from './types'

const DAY = 24 * 3600 * 1000

// how long since the latest move to applied, with a tone: warm once it's been more than a week
export function lastApplied(changes: JobChange[], now: number): { text: string; warm: boolean } | null {
  // newest move into the applied stage, junk dates are skipped
  const times = changes
    .filter(c => c.to === 'applied')
    .map(c => new Date(c.at).getTime())
    .filter(t => Number.isFinite(t) && t <= now)
  if (!times.length) return null
  const days = Math.floor((now - Math.max(...times)) / DAY)
  const text = days === 0 ? 'last application today' : days === 1 ? 'last application yesterday' : `last application ${days} days ago`
  return { text, warm: days > 7 }
}
