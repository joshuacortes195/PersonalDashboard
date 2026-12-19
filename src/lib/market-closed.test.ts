import { describe, expect, it } from 'vitest'
import { isMarketClosedDay, marketClosedNote } from './market-closed'

// noon in new york as a utc date, so the day never slips
const at = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d, 17))

describe('marketClosedNote', () => {
  it('says friday on a weekend', () => {
    expect(marketClosedNote(at(2026, 12, 20))).toBe('markets closed, prices from Friday')
    expect(marketClosedNote(at(2026, 12, 19))).toBe('markets closed, prices from Friday')
  })
  it('stays quiet on a trading day', () => {
    expect(marketClosedNote(at(2026, 12, 21))).toBeNull()
    expect(marketClosedNote(at(2026, 12, 23))).toBeNull()
  })
  it('names the last trading day after a long weekend', () => {
    // memorial day 2026 is monday may 25
    expect(marketClosedNote(at(2026, 5, 25))).toBe('markets closed, prices from Friday')
    // christmas 2026 is a friday, so thursday was the last trade
    expect(marketClosedNote(at(2026, 12, 25))).toBe('markets closed, prices from Thursday')
  })
})

describe('isMarketClosedDay', () => {
  it('knows the usual holidays', () => {
    expect(isMarketClosedDay({ y: 2026, m: 11, d: 26 })).toBe(true) // thanksgiving
    expect(isMarketClosedDay({ y: 2026, m: 4, d: 3 })).toBe(true) // good friday
    expect(isMarketClosedDay({ y: 2026, m: 7, d: 3 })).toBe(true) // july 4 on a saturday moves to friday
    expect(isMarketClosedDay({ y: 2026, m: 1, d: 19 })).toBe(true) // mlk day
  })
  it('keeps normal weekdays open', () => {
    expect(isMarketClosedDay({ y: 2026, m: 12, d: 22 })).toBe(false)
  })
})
