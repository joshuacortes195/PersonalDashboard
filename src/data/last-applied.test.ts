import { describe, expect, it } from 'vitest'
import { lastApplied } from './last-applied'
import type { JobChange } from './types'

const now = new Date('2026-12-16T12:00:00Z').getTime()
const move = (to: string, daysAgo: number): JobChange => ({
  id: `${to}${daysAgo}`, title: 'Role', company: 'Co', from: null, to, source: null,
  at: new Date(now - daysAgo * 24 * 3600 * 1000).toISOString(),
})

describe('lastApplied', () => {
  it('is null when nothing was applied', () => {
    expect(lastApplied([], now)).toBeNull()
    expect(lastApplied([move('oa', 1)], now)).toBeNull()
  })
  it('counts days from the newest applied move', () => {
    expect(lastApplied([move('applied', 5), move('applied', 3), move('oa', 0)], now)).toEqual({ text: 'last application 3 days ago', warm: false })
  })
  it('says today and yesterday', () => {
    expect(lastApplied([move('applied', 0)], now)?.text).toBe('last application today')
    expect(lastApplied([move('applied', 1)], now)?.text).toBe('last application yesterday')
  })
  it('turns warm after a week', () => {
    expect(lastApplied([move('applied', 7)], now)?.warm).toBe(false)
    expect(lastApplied([move('applied', 8)], now)?.warm).toBe(true)
  })
})
