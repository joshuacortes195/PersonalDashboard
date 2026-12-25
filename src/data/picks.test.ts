import { describe, expect, it } from 'vitest'
import { newPickNote } from './picks'
import type { Pick } from './types'

const pick = (ticker: string, status: Pick['status']): Pick => ({ ticker, rank: 1, sector: null, status, reasons: [] })

describe('newPickNote', () => {
  it('counts the new picks', () => {
    expect(newPickNote([pick('AAA', 'new'), pick('BBB', 'new'), pick('CCC', 'kept'), pick('DDD', 'sold')])).toBe('2 new')
  })
  it('says no changes when everything was kept', () => {
    expect(newPickNote([pick('AAA', 'kept')])).toBe('no changes')
  })
  it('stays quiet with nothing held', () => {
    expect(newPickNote([pick('AAA', 'sold')])).toBeNull()
  })
})
