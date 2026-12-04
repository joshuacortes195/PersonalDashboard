import ICAL from 'ical.js'

// one calendar event, ready for the calendar_events table
export type EventRow = {
  id: string
  title: string
  starts_at: string
  ends_at: string | null
  all_day: boolean
  calendar: string | null
  location: string | null
}

// how many times a repeating event can expand before we stop, so a bad rule can't loop forever
const MAX_REPEATS = 500

// turns one ics file into every event that falls between from and to, repeats included
export function eventsInWindow(ics: string, from: Date, to: Date, calendar: string | null = null): EventRow[] {
  const root = new ICAL.Component(ICAL.parse(ics))
  const vevents = root.getAllSubcomponents('vevent')
  const out: EventRow[] = []

  // repeat exceptions (a moved single meeting) are handled by their parent, so skip them here
  const masters = vevents.filter(v => !v.hasProperty('recurrence-id'))
  const exceptions = vevents.filter(v => v.hasProperty('recurrence-id'))

  for (const vevent of masters) {
    const event = new ICAL.Event(vevent)
    for (const ex of exceptions) {
      const e = new ICAL.Event(ex)
      if (e.uid === event.uid) event.relateException(ex)
    }

    // pushes one occurrence if it overlaps the window
    const add = (start: ICAL.Time, end: ICAL.Time | null, title: string, location: string | null) => {
      const s = start.toJSDate()
      const e = end ? end.toJSDate() : null
      if (s > to || (e ?? s) < from) return
      out.push({
        id: `${event.uid}|${start.toString()}`,
        title: title || '(no title)',
        starts_at: s.toISOString(),
        ends_at: e ? e.toISOString() : null,
        all_day: start.isDate,
        calendar,
        location: location || null,
      })
    }

    if (!event.isRecurring()) {
      add(event.startDate, event.endDate, event.summary, event.location)
      continue
    }

    // walks the repeat rule forward until it passes the end of the window
    const it = event.iterator()
    let next: ICAL.Time | null
    let count = 0
    while ((next = it.next()) && count++ < MAX_REPEATS) {
      if (next.toJSDate() > to) break
      const occ = event.getOccurrenceDetails(next)
      add(occ.startDate, occ.endDate, occ.item.summary, occ.item.location)
    }
  }
  return out.sort((a, b) => a.starts_at.localeCompare(b.starts_at))
}
