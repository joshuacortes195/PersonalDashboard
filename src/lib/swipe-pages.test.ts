import { describe, expect, it } from 'vitest'
import { swipeTarget } from './swipe-pages'

describe('swipeTarget', () => {
  it('swipes left to the next page and right to the previous one', () => {
    expect(swipeTarget('Jobs', -120, 10)).toBe('Markets')
    expect(swipeTarget('Jobs', 120, 10)).toBe('Overview')
  })
  it('stops at the first and last page', () => {
    expect(swipeTarget('Overview', 150, 0)).toBeNull()
    expect(swipeTarget('School', -150, 0)).toBeNull()
  })
  it('ignores short or mostly vertical drags', () => {
    expect(swipeTarget('Jobs', -40, 0)).toBeNull()
    expect(swipeTarget('Jobs', -100, 80)).toBeNull()
  })
})
