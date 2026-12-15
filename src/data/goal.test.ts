import { describe, expect, it } from 'vitest'
import { cleanGoal, goalFill, DEFAULT_GOAL, MAX_GOAL } from './goal'

describe('cleanGoal', () => {
  it('keeps a normal number', () => expect(cleanGoal('8')).toBe(8))
  it('falls back for junk or nothing', () => {
    expect(cleanGoal(null)).toBe(DEFAULT_GOAL)
    expect(cleanGoal('abc')).toBe(DEFAULT_GOAL)
    expect(cleanGoal(0)).toBe(DEFAULT_GOAL)
  })
  it('caps a huge number', () => expect(cleanGoal(999)).toBe(MAX_GOAL))
})

describe('goalFill', () => {
  it('fills with progress and stops at full', () => {
    expect(goalFill(0, 5)).toBe(0)
    expect(goalFill(2, 4)).toBe(0.5)
    expect(goalFill(9, 5)).toBe(1)
  })
  it('stays empty with no goal', () => expect(goalFill(3, 0)).toBe(0))
})
