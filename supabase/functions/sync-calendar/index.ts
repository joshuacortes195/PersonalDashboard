// reads my icloud calendars every 15 minutes over caldav
import { createDAVClient } from 'tsdav'
import { cronJob, env } from '../_shared/runtime.ts'
import { eventsInWindow, type EventRow } from '../_shared/lib/ics.ts'

cronJob('calendar', async db => {
  const client = await createDAVClient({
    serverUrl: 'https://caldav.icloud.com',
    credentials: { username: env('ICLOUD_EMAIL'), password: env('ICLOUD_APP_PASSWORD') },
    authMethod: 'Basic',
    defaultAccountType: 'caldav',
  })

  // yesterday through two weeks out
  const from = new Date(Date.now() - 86400_000)
  const to = new Date(Date.now() + 14 * 86400_000)

  // only real event calendars, skips reminders lists
  const calendars = (await client.fetchCalendars()).filter(c => !c.components || c.components.includes('VEVENT'))
  const rows: EventRow[] = []
  for (const calendar of calendars) {
    const objects = await client.fetchCalendarObjects({ calendar, timeRange: { start: from.toISOString(), end: to.toISOString() } })
    const name = typeof calendar.displayName === 'string' ? calendar.displayName : null
    for (const obj of objects) {
      if (typeof obj.data !== 'string') continue
      try {
        rows.push(...eventsInWindow(obj.data, from, to, name))
      } catch {
        // one broken event shouldn't stop the rest
      }
    }
  }

  // replaces everything from yesterday on
  await db.from('calendar_events').delete().gte('starts_at', from.toISOString())
  if (rows.length) await db.from('calendar_events').upsert(rows)
  return `${rows.length} events from ${calendars.length} calendars`
})
