import { describe, expect, it } from 'vitest'
import { milestones, worstDrop, type EquityDay } from './milestones.ts'

// builds days from a list of equity values, spy stays flat unless given
const days = (equity: number[], spy: number[] = equity.map(() => 100)): EquityDay[] =>
  equity.map((e, i) => ({ day: `2026-12-${String(i + 1).padStart(2, '0')}`, equity: e, spy_close: spy[i] }))

describe('milestones', () => {
  // not enough history means no pushes
  it('stays quiet with under five days', () => {
    expect(milestones(days([100, 101, 102, 103]))).toEqual([])
  })

  // crossing half a point over spy fires once, then stays quiet while it keeps leading
  it('says when the bot pulls ahead, once', () => {
    const hit = milestones(days([100, 100, 100, 100, 101]))
    expect(hit).toHaveLength(1)
    expect(hit[0]).toMatchObject({ key: 'ahead:2026-12-05', title: 'The bot pulled ahead of SPY' })
    expect(milestones(days([100, 100, 100, 101, 102]))).toEqual([])
  })

  // falling more than half a point under spy fires
  it('says when the bot falls behind', () => {
    const hit = milestones(days([100, 100, 100, 100, 99], [100, 100, 100, 100, 100]))
    expect(hit.map(m => m.key)).toContain('behind:2026-12-05')
  })

  // a new deepest drop of at least 2% fires, a smaller or repeated one does not
  it('flags a new worst drop', () => {
    expect(worstDrop(days([100, 110, 99]))).toBeCloseTo(-10)
    const hit = milestones(days([100, 110, 108, 106, 104], [100, 110, 108, 106, 104]))
    expect(hit.map(m => m.key)).toContain('drop:2026-12-05')
    expect(milestones(days([100, 110, 99, 100, 99.5], [100, 110, 99, 100, 99.5]))).toEqual([])
    expect(milestones(days([100, 101, 100.5, 100.2, 100]))).toEqual([])
  })
})
