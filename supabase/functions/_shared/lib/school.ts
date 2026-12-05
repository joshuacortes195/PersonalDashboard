// turns canvas planner items, or its calendar feed, into assignment rows
import { eventsInWindow } from './ics.ts'

export type AssignmentRow = {
  id: string
  course: string | null
  title: string
  due_at: string | null
  url: string | null
  submitted: boolean
  points: number | null
  score: number | null
  source: 'canvas' | 'canvas-feed'
}

// the parts of a canvas planner item we use
type PlannerItem = {
  plannable_id: number | string
  plannable_type: string
  plannable_date?: string | null
  context_name?: string | null
  html_url?: string | null
  plannable?: { title?: string; due_at?: string | null; points_possible?: number | null }
  submissions?: false | { submitted?: boolean; graded?: boolean; excused?: boolean } | null
}

// only things with a due date matter, announcements and discussions without one get skipped
const DUE_TYPES = new Set(['assignment', 'quiz', 'discussion_topic', 'wiki_page', 'planner_note'])

// maps the canvas api's planner items
export function fromPlanner(items: PlannerItem[], baseUrl: string): AssignmentRow[] {
  return items
    .filter(i => DUE_TYPES.has(i.plannable_type))
    .map(i => {
      const sub = i.submissions || null
      return {
        id: `${i.plannable_type}:${i.plannable_id}`,
        course: i.context_name ?? null,
        title: i.plannable?.title ?? 'Untitled',
        due_at: i.plannable?.due_at ?? i.plannable_date ?? null,
        url: i.html_url ? new URL(i.html_url, baseUrl).toString() : null,
        submitted: !!(sub && (sub.submitted || sub.excused)),
        points: i.plannable?.points_possible ?? null,
        score: null,
        source: 'canvas' as const,
      }
    })
}

// canvas feed titles look like "Lab 4 [EGR 325 Database Systems]", this splits that up
export function splitFeedTitle(summary: string) {
  const m = summary.match(/^(.*?)\s*\[([^\]]+)\]\s*$/)
  return m ? { title: m[1], course: cleanCourse(m[2]) } : { title: summary, course: null }
}

// cbu's feed uses section codes like "202710.TS.ENGR3250.A", this turns that into "ENGR 3250"
export function cleanCourse(raw: string) {
  const m = raw.match(/^\d{6}\.[A-Z]+\.([A-Z]{2,5})(\d{3,4}[A-Z]?)\.[A-Z0-9]+$/)
  return m ? `${m[1]} ${m[2]}` : raw
}

// the time zone canvas due dates are meant in, my school is in california
export const SCHOOL_TZ = 'America/Los_Angeles'

// 11:59 pm on a calendar date in a time zone, as a real moment. canvas counts a date-only due date as due by then
export function endOfDayIn(date: string, timeZone: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const guess = Date.UTC(y, m - 1, d, 23, 59)
  // how far that zone is from utc at that moment, read back from what its clock shows
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(new Date(guess))
      .map(p => [p.type, p.value]),
  )
  const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute)
  return new Date(guess - (shown - guess)).toISOString()
}

// the fallback when tokens are blocked: the calendar feed link from canvas
export function fromFeed(ics: string, from: Date, to: Date): AssignmentRow[] {
  return eventsInWindow(ics, from, to).map(e => {
    const { title, course } = splitFeedTitle(e.title)
    // a date with no time used to land on midnight utc, which is the afternoon before here
    const due = e.all_day ? endOfDayIn(e.starts_at.slice(0, 10), SCHOOL_TZ) : e.starts_at
    return { id: `feed:${e.id}`, course, title, due_at: due, url: null, submitted: false, points: null, score: null, source: 'canvas-feed' as const }
  })
}
