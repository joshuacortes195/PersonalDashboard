import { describe, expect, it } from 'vitest'
import { eventsInWindow } from './ics.ts'

// wraps events in a calendar file
const cal = (body: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:test\r\n${body}END:VCALENDAR\r\n`

describe('calendar events', () => {
  const from = new Date('2026-12-07T00:00:00Z')
  const to = new Date('2026-12-14T00:00:00Z')

  // a one time event inside the week shows up once
  it('keeps a single event in the window', () => {
    const rows = eventsInWindow(cal('BEGIN:VEVENT\r\nUID:a\r\nSUMMARY:Ormco shift\r\nDTSTART:20261208T210000Z\r\nDTEND:20261209T010000Z\r\nEND:VEVENT\r\n'), from, to, 'Work')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ title: 'Ormco shift', calendar: 'Work', all_day: false, starts_at: '2026-12-08T21:00:00.000Z' })
  })

  // a daily repeat expands into one row per day inside the window only
  it('expands a repeating event', () => {
    const rows = eventsInWindow(cal('BEGIN:VEVENT\r\nUID:b\r\nSUMMARY:Treadmill walk\r\nDTSTART:20261201T040000Z\r\nDTEND:20261201T043000Z\r\nRRULE:FREQ=DAILY\r\nEND:VEVENT\r\n'), from, to)
    expect(rows).toHaveLength(7)
    expect(new Set(rows.map(r => r.id)).size).toBe(7)
  })

  // one moved meeting replaces its usual time
  it('uses the moved time for an exception', () => {
    const rows = eventsInWindow(cal(
      'BEGIN:VEVENT\r\nUID:c\r\nSUMMARY:Muay Thai\r\nDTSTART:20261208T023000Z\r\nDTEND:20261208T033000Z\r\nRRULE:FREQ=WEEKLY;COUNT=2\r\nEND:VEVENT\r\n' +
      'BEGIN:VEVENT\r\nUID:c\r\nRECURRENCE-ID:20261208T023000Z\r\nSUMMARY:Muay Thai (late)\r\nDTSTART:20261208T040000Z\r\nDTEND:20261208T050000Z\r\nEND:VEVENT\r\n',
    ), from, to)
    expect(rows).toHaveLength(1)
    expect(rows[0].title).toBe('Muay Thai (late)')
    expect(rows[0].starts_at).toBe('2026-12-08T04:00:00.000Z')
  })

  // events outside the week are left out
  it('drops events outside the window', () => {
    const rows = eventsInWindow(cal('BEGIN:VEVENT\r\nUID:d\r\nSUMMARY:Old\r\nDTSTART:20261101T040000Z\r\nEND:VEVENT\r\n'), from, to)
    expect(rows).toHaveLength(0)
  })
})
