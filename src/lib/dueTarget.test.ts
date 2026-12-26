import { describe, expect, it } from 'vitest'
import { dueTarget } from './apps'
import { countdown } from './format'
import type { Deadline } from '../data/types'

const base = { title: 'OA due', detail: '', dueAt: '2026-01-01T00:00:00Z', name: 'x', course: null }

describe('dueTarget', () => {
  it('opens the posting for a job with a link', () => {
    const d: Deadline = { ...base, kind: 'job', url: 'https://example.com/job' }
    expect(dueTarget(d, [])?.web).toBe('https://example.com/job')
  })
  it('falls back to the tracker for a job without one', () => {
    const d: Deadline = { ...base, kind: 'job' }
    expect(dueTarget(d, [])?.name).toBe('ResumeFit')
  })
  it('opens canvas for school work', () => {
    const d: Deadline = { ...base, kind: 'school' }
    expect(dueTarget(d, [{ url: 'https://school.example.edu/courses/1' }])?.name).toBe('Canvas')
    expect(dueTarget(d, [{ url: null }])).toBeNull()
  })
})

describe('countdown', () => {
  it('counts in days, tomorrow, hours and soon', () => {
    const now = Date.parse('2026-01-01T00:00:00Z')
    const at = (h: number) => new Date(now + h * 3_600_000).toISOString()
    expect(countdown(at(72), now)).toBe('in 3 days')
    expect(countdown(at(30), now)).toBe('tomorrow')
    expect(countdown(at(5), now)).toBe('in 5 hours')
    expect(countdown(at(0.2), now)).toBe('soon')
  })
})
