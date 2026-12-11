import { describe, expect, it } from 'vitest'
import { stockDetail } from './stockDetail'

describe('stockDetail', () => {
  it('works out the range, average cost and gain', () => {
    const d = stockDetail([100, 105, 110], 120, 2, 200)
    expect(d.line).toEqual([100, 105, 120])
    expect(d.rangePct).toBeCloseTo(20)
    expect(d.avgCost).toBe(100)
    expect(d.gain).toBe(40)
    expect(d.gainPct).toBeCloseTo(20)
  })

  it('has no line when there is too little history', () => {
    expect(stockDetail([100], 120, 1, 100).line).toBeNull()
    expect(stockDetail(undefined, 120, 1, 100).rangePct).toBeNull()
  })

  it('leaves the gain empty without a cost or a price', () => {
    expect(stockDetail([1, 2], 2, 1, null)).toMatchObject({ avgCost: null, gain: null, gainPct: null })
    expect(stockDetail([1, 2], null, 1, 1).gain).toBeNull()
  })
})
