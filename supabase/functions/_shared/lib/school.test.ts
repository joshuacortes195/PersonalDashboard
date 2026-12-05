import { describe, expect, it } from 'vitest'
import { endOfDayIn, fromFeed, fromPlanner, splitFeedTitle } from './school.ts'

describe('canvas', () => {
  // planner items become rows, announcements without a due date are dropped
  it('maps planner items', () => {
    const rows = fromPlanner([
      { plannable_id: 11, plannable_type: 'assignment', context_name: 'EGR 325', html_url: '/courses/1/assignments/11', plannable: { title: 'HW5', due_at: '2026-12-09T07:59:00Z', points_possible: 20 }, submissions: { submitted: true } },
      { plannable_id: 12, plannable_type: 'announcement', plannable: { title: 'Welcome' } },
      { plannable_id: 13, plannable_type: 'quiz', plannable: { title: 'Quiz 3', due_at: null }, plannable_date: '2026-12-10T07:59:00Z', submissions: false },
    ], 'https://canvas.example.edu')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ id: 'assignment:11', course: 'EGR 325', submitted: true, points: 20, url: 'https://canvas.example.edu/courses/1/assignments/11' })
    expect(rows[1]).toMatchObject({ id: 'quiz:13', due_at: '2026-12-10T07:59:00Z', submitted: false })
  })

  // the feed puts the course in square brackets at the end
  it('splits feed titles', () => {
    expect(splitFeedTitle('Lab 4 [EGR 325 Database Systems]')).toEqual({ title: 'Lab 4', course: 'EGR 325 Database Systems' })
    expect(splitFeedTitle('Office hours')).toEqual({ title: 'Office hours', course: null })
    // cbu section codes come out as the plain course number
    expect(splitFeedTitle('Sprint 3 [202710.TS.ENGR3250.A]')).toEqual({ title: 'Sprint 3', course: 'ENGR 3250' })
    expect(splitFeedTitle('Final [202710.TS.CSCI3220.A]').course).toBe('CSCI 3220')
  })

  // the feed fallback turns events into assignments
  it('reads the calendar feed', () => {
    const ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\nBEGIN:VEVENT\r\nUID:event-assignment-5\r\nSUMMARY:Final paper [ENGR 3060]\r\nDTSTART:20261210T075900Z\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'
    const rows = fromFeed(ics, new Date('2026-12-01'), new Date('2026-12-31'))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ title: 'Final paper', course: 'ENGR 3060', source: 'canvas-feed' })
  })
})

// date-only due dates mean the end of that day in california, not midnight utc
describe('feed due dates', () => {
  it('puts a date-only due date at 11:59 pm pacific', () => {
    // december is standard time, 8 hours behind
    expect(endOfDayIn('2026-12-06', 'America/Los_Angeles')).toBe('2026-12-07T07:59:00.000Z')
    // july is daylight time, 7 hours behind
    expect(endOfDayIn('2027-07-04', 'America/Los_Angeles')).toBe('2027-07-05T06:59:00.000Z')
  })

  it('reads a date-only feed item as due that evening, and keeps real times as they are', () => {
    const ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\nBEGIN:VEVENT\r\nUID:a1\r\nSUMMARY:Sprint 3 [202710.TS.ENGR3250.A]\r\nDTSTART;VALUE=DATE:20261206\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:a2\r\nSUMMARY:Quiz [ENGR 3060]\r\nDTSTART:20261210T075900Z\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'
    const rows = fromFeed(ics, new Date('2026-12-01'), new Date('2026-12-31'))
    expect(rows.find(r => r.title === 'Sprint 3')?.due_at).toBe('2026-12-07T07:59:00.000Z')
    expect(rows.find(r => r.title === 'Quiz')?.due_at).toBe('2026-12-10T07:59:00.000Z')
  })
})
