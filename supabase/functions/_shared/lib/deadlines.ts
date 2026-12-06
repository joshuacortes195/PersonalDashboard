// works out what is due tomorrow (my time) and the push text for it
import { endOfDayIn, SCHOOL_TZ } from './school.ts'

export type Due = { kind: 'school' | 'oa' | 'interview'; title: string; at: string }

// the calendar date in my time zone, like 2026-12-06
export function dateIn(now: Date, timeZone = SCHOOL_TZ): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

// the hour on my clock, 0 to 23
export function hourIn(now: Date, timeZone = SCHOOL_TZ): number {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(now))
}

// the start and end of tomorrow on my clock, as real moments
export function tomorrowWindow(now: Date, timeZone = SCHOOL_TZ) {
  const today = dateIn(now, timeZone)
  const next = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10) + 1)).toISOString().slice(0, 10)
  const start = new Date(new Date(endOfDayIn(today, timeZone)).getTime() + 60_000)
  return { day: next, start, end: new Date(endOfDayIn(next, timeZone)) }
}

// keeps what falls inside tomorrow, soonest first
export function dueTomorrow(items: Due[], now: Date): Due[] {
  const { start, end } = tomorrowWindow(now)
  return items.filter(i => { const t = new Date(i.at); return t >= start && t <= end }).sort((a, b) => a.at.localeCompare(b.at))
}

const KIND = { school: 'Due', oa: 'OA', interview: 'Interview' }

// the push, one line for each thing, up to four
export function deadlineAlert(items: Due[]) {
  const lines = items.slice(0, 4).map(i => `${KIND[i.kind]}: ${i.title}`)
  if (items.length > 4) lines.push(`and ${items.length - 4} more`)
  return { title: items.length === 1 ? 'Due tomorrow' : `${items.length} things due tomorrow`, body: lines.join('\n'), url: '/' }
}
