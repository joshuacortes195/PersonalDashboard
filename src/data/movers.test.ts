import { describe, it, expect } from 'vitest'
import { byBiggestMove, dayMove } from './movers'

describe('movers', () => {
  // percent change from yesterday's close
  it('works out the day move', () => {
    expect(dayMove(110, 100)).toBeCloseTo(10)
    expect(dayMove(null, 100)).toBeNull()
    expect(dayMove(100, null)).toBeNull()
  })

  // big drops count as much as big gains, no quote goes last
  it('puts the biggest move first and unquoted last', () => {
    const list = [
      { t: 'A', price: 101, prevClose: 100 },
      { t: 'B', price: null, prevClose: null },
      { t: 'C', price: 90, prevClose: 100 },
      { t: 'D', price: 102, prevClose: 100 },
    ]
    expect(byBiggestMove(list).map(x => x.t)).toEqual(['C', 'D', 'A', 'B'])
  })

  // equal moves keep the order they came in
  it('keeps ties in order', () => {
    const list = [{ t: 'X', price: 100, prevClose: 100 }, { t: 'Y', price: 100, prevClose: 100 }]
    expect(byBiggestMove(list).map(x => x.t)).toEqual(['X', 'Y'])
  })
})
