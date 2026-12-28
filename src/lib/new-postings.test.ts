import { describe, expect, it } from 'vitest'
import { countNew, isNewSince, isStale } from './new-postings'
import type { Posting } from '../data/types'

// a small posting to test with
const post = (id: string, postedAt: string, match: number | null = 60): Posting => ({
  id, role: 'Intern', company: 'Acme', location: 'Remote', url: 'https://example.com', match, resume: null, postedAt, source: null,
})

describe('new postings', () => {
  const since = new Date('2026-12-10T12:00:00Z').getTime()

  it('only counts postings added after the last visit', () => {
    const list = [post('a', '2026-12-11T00:00:00Z'), post('b', '2026-12-09T00:00:00Z')]
    expect(countNew(list, since)).toBe(1)
    expect(isNewSince(list[0], since)).toBe(true)
    expect(isNewSince(list[1], since)).toBe(false)
  })

  it('leaves out postings the list would hide', () => {
    const list = [post('a', '2026-12-11T00:00:00Z', 5), post('b', '2026-12-11T00:00:00Z', null)]
    expect(countNew(list, since)).toBe(0)
  })
})

describe('stale postings', () => {
  const now = new Date('2026-12-28T12:00:00Z').getTime()

  it('dims postings older than three weeks only', () => {
    expect(isStale(post('a', '2026-12-01T00:00:00Z'), now)).toBe(true)
    expect(isStale(post('b', '2026-12-10T00:00:00Z'), now)).toBe(false)
  })

  it('treats a bad date as fresh', () => {
    expect(isStale(post('c', 'nope'), now)).toBe(false)
  })
})
