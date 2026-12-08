import { describe, expect, it } from 'vitest'
import { clockIn, dateIn, recapPush } from './weekpush.ts'

const empty = { applied: 0, interviews: 0, moves: 0, botPct: null, spyPct: null, schoolDue: 0, schoolDone: 0 }

describe('recapPush', () => {
  // a week with nothing in it sends nothing
  it('stays quiet on an empty week', () => {
    expect(recapPush(empty)).toBeNull()
  })

  // all three parts show up in one line
  it('sums up jobs, the bot and school', () => {
    const p = recapPush({ ...empty, applied: 4, interviews: 1, botPct: 1.25, spyPct: -0.5, schoolDue: 5, schoolDone: 3 })
    expect(p?.body).toBe('4 applications sent · 1 interview · bot +1.3% vs SPY -0.5% · 3 of 5 school items handed in')
  })

  // moves only show when there were no applications or interviews
  it('falls back to job moves', () => {
    expect(recapPush({ ...empty, moves: 1 })?.body).toBe('1 job move')
  })
})

describe('clockIn', () => {
  // sunday 6pm pacific in winter is monday 2 utc
  it('finds sunday evening on my clock', () => {
    expect(clockIn(new Date('2026-12-07T02:30:00Z'))).toEqual({ day: 0, hour: 18 })
    expect(dateIn(new Date('2026-12-07T02:30:00Z'))).toBe('2026-12-06')
  })
})
