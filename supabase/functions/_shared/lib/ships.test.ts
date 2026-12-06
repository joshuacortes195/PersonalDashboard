import { describe, expect, it } from 'vitest'
import { isSha } from './ships.ts'

// only a full lowercase commit id counts
describe('isSha', () => {
  it('takes full commit ids only', () => {
    expect(isSha('a'.repeat(40))).toBe(true)
    expect(isSha('A'.repeat(40))).toBe(false)
    expect(isSha('a'.repeat(39))).toBe(false)
    expect(isSha(`${'a'.repeat(40)}\n`)).toBe(false)
    expect(isSha(null)).toBe(false)
  })
})
