import { describe, expect, it } from 'vitest'
import { staleLine } from './stale'

const now = Date.parse('2026-12-08T12:00:00Z')
const row = (source: string, hoursAgo: number) => ({ source, ok: true, message: null, ranAt: new Date(now - hoursAgo * 3600_000).toISOString() })

describe('staleLine', () => {
  it('stays quiet while the source is fresh', () => {
    expect(staleLine([row('jobs', 3)], 'postings', now)).toBeNull()
  })
  it('says how long in hours then days', () => {
    expect(staleLine([row('jobs', 30)], 'postings', now)).toBe('updated 30 hours ago')
    expect(staleLine([row('canvas', 60)], 'school', now)).toBe('updated 2 days ago')
  })
  it('ignores tiles with no feed or no sync row', () => {
    expect(staleLine([row('jobs', 99)], 'watchlist', now)).toBeNull()
    expect(staleLine([], 'postings', now)).toBeNull()
  })
  it('gives the bot four days', () => {
    expect(staleLine([row('bot', 72)], 'bot', now)).toBeNull()
    expect(staleLine([row('bot', 100)], 'ai', now)).toBe('updated 4 days ago')
  })
})
