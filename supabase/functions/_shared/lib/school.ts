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

// the fallback when tokens are blocked: the calendar feed link from canvas
export function fromFeed(ics: string, from: Date, to: Date): AssignmentRow[] {
  return eventsInWindow(ics, from, to).map(e => {
    const { title, course } = splitFeedTitle(e.title)
    return { id: `feed:${e.id}`, course, title, due_at: e.starts_at, url: null, submitted: false, points: null, score: null, source: 'canvas-feed' as const }
  })
}
