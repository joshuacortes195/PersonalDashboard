import { describe, expect, it } from 'vitest'
import { headlineSentiment, historyRows, isRateLimited, newsRow, quoteRow } from './markets.ts'

describe('markets', () => {
  // a normal quote keeps finnhub's percent change
  it('maps a quote', () => {
    expect(quoteRow('NVDA', { c: 182.4, d: 3.75, dp: 2.1, h: 183, l: 179, o: 180, pc: 178.65 })).toMatchObject({ symbol: 'NVDA', price: 182.4, prev_close: 178.65, change_pct: 2.1 })
  })

  // finnhub answers all zeros for a ticker it doesn't know
  it('skips an empty quote', () => {
    expect(quoteRow('XXXX', { c: 0, d: null, dp: null, h: 0, l: 0, o: 0, pc: 0 })).toBeNull()
  })

  // headline mood goes up and down with the words
  it('scores headlines', () => {
    expect(headlineSentiment('Nvidia beats estimates as data center sales surge')).toBe(1)
    expect(headlineSentiment('Tesla shares drop after deliveries miss')).toBe(-1)
    expect(headlineSentiment('Apple holds event in Cupertino')).toBe(0)
  })

  // news ids are unique per ticker
  it('maps news', () => {
    const row = newsRow('AMD', { id: 7, headline: 'AMD gains', url: 'u', source: 's', datetime: 1764806400 })
    expect(row.id).toBe('AMD:7')
    expect(row.published_at).toBe('2025-12-04T00:00:00.000Z')
  })

  // daily closes come out of alpha vantage's nested shape
  it('reads daily history and spots the limit note', () => {
    expect(historyRows('AAPL', { 'Time Series (Daily)': { '2026-12-03': { '4. close': '236.10' } } })).toEqual([{ symbol: 'AAPL', day: '2026-12-03', close: 236.1 }])
    expect(historyRows('AAPL', { Information: 'limit' })).toEqual([])
    expect(isRateLimited({ Information: 'limit' })).toBe(true)
  })

  // the summary is stored trimmed, and a blank one becomes null
  it('keeps a trimmed summary on news rows', () => {
    const base = { id: 1, headline: 'Apple holds event', url: 'https://x.test', source: 'Wire', datetime: 1_765_000_000 }
    expect(newsRow('AAPL', { ...base, summary: '  A short note.  ' }).summary).toBe('A short note.')
    expect(newsRow('AAPL', { ...base, summary: '   ' }).summary).toBeNull()
    expect(newsRow('AAPL', base).summary).toBeNull()
  })
})
