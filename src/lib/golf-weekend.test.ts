import { describe, expect, it } from 'vitest'
import { isWeekendDeal } from './golf-weekend'

describe('isWeekendDeal', () => {
  it('matches saturday and sunday tee times', () => {
    expect(isWeekendDeal({ teeTime: 'Sat, Dec 6, 7:40 AM' })).toBe(true)
    expect(isWeekendDeal({ teeTime: 'sunday 9:00 AM' })).toBe(true)
    expect(isWeekendDeal({ teeTime: ' Sat 7:40 AM' })).toBe(true)
  })
  it('skips weekdays and missing times', () => {
    expect(isWeekendDeal({ teeTime: 'Tue, Dec 9, 7:40 AM' })).toBe(false)
    expect(isWeekendDeal({ teeTime: 'Thu 1:00 PM' })).toBe(false)
    expect(isWeekendDeal({ teeTime: null })).toBe(false)
  })
})
