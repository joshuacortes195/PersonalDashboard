// pulls the next three weeks of canvas work every hour, from the api or the calendar feed
import { cronJob, getJson, maybeEnv } from '../_shared/runtime.ts'
import { fromFeed, fromPlanner, type AssignmentRow } from '../_shared/lib/school.ts'

cronJob('canvas', async db => {
  const base = maybeEnv('CANVAS_BASE_URL')
  const token = maybeEnv('CANVAS_TOKEN')
  const feed = maybeEnv('CANVAS_FEED_URL')
  const from = new Date(Date.now() - 2 * 86400_000)
  const to = new Date(Date.now() + 21 * 86400_000)

  let rows: AssignmentRow[]
  if (base && token) {
    // the planner has assignments, quizzes and discussions with whether i've turned them in
    const q = new URLSearchParams({ start_date: from.toISOString(), end_date: to.toISOString(), per_page: '100' })
    const items = await getJson<Parameters<typeof fromPlanner>[0]>(`${base}/api/v1/planner/items?${q}`, { headers: { Authorization: `Bearer ${token}` } })
    rows = fromPlanner(items, base)
  } else if (feed) {
    // no token allowed, so just titles and due dates from the feed
    const res = await fetch(feed, { signal: AbortSignal.timeout(25_000) })
    if (!res.ok) throw new Error(`Canvas feed answered ${res.status}`)
    rows = fromFeed(await res.text(), from, to)
  } else {
    return 'not set up'
  }

  // replaces the window so finished or removed work drops off
  await db.from('assignments').delete().gte('due_at', from.toISOString())
  if (rows.length) await db.from('assignments').upsert(rows)
  return `${rows.length} items`
})
