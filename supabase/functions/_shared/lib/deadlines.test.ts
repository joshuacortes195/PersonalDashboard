import { describe, expect, it } from 'vitest'
import { deadlineAlert, dueTomorrow, hourIn, tomorrowWindow, type Due } from './deadlines.ts'

// 8pm pacific on dec 6 is 4am utc on dec 7
const eight = new Date('2026-12-07T04:00:00Z')

describe('deadlines', () => {
  // the hour is read on my clock, winter and summer
  it('reads the pacific hour', () => {
    expect(hourIn(eight)).toBe(20)
    expect(hourIn(new Date('2027-07-07T03:00:00Z'))).toBe(20)
  })

  // tomorrow runs midnight to 11:59pm pacific
  it('finds tomorrow', () => {
    const w = tomorrowWindow(eight)
    expect(w.day).toBe('2026-12-07')
    expect(w.start.toISOString()).toBe('2026-12-07T08:00:00.000Z')
    expect(w.end.toISOString()).toBe('2026-12-08T07:59:00.000Z')
  })

  // only tomorrow's things are kept, in time order
  it('keeps only what is due tomorrow', () => {
    const items: Due[] = [
      { kind: 'school', title: 'Lab 4', at: '2026-12-08T07:59:00Z' },
      { kind: 'school', title: 'Today thing', at: '2026-12-07T07:00:00Z' },
      { kind: 'interview', title: 'Acme', at: '2026-12-07T18:00:00Z' },
      { kind: 'oa', title: 'Later', at: '2026-12-09T18:00:00Z' },
    ]
    expect(dueTomorrow(items, eight).map(i => i.title)).toEqual(['Acme', 'Lab 4'])
  })

  // the push text lists each one and caps at four
  it('writes the push', () => {
    const one: Due[] = [{ kind: 'oa', title: 'Acme', at: '' }]
    expect(deadlineAlert(one)).toMatchObject({ title: 'Due tomorrow', body: 'OA: Acme' })
    const six = Array.from({ length: 6 }, (_, i): Due => ({ kind: 'school', title: `T${i}`, at: '' }))
    const a = deadlineAlert(six)
    expect(a.title).toBe('6 things due tomorrow')
    expect(a.body.split('\n')).toHaveLength(5)
    expect(a.body).toContain('and 2 more')
  })
})
