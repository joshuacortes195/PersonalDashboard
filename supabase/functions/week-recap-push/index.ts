// sunday at 6pm my time, one push that sums up the week
import { cronJob } from '../_shared/runtime.ts'
import { sendPush } from '../_shared/push.ts'
import { clockIn, dateIn, recapPush } from '../_shared/lib/weekpush.ts'

cronJob('week-recap-push', async db => {
  const now = new Date()
  // the schedule fires at both 1 and 2 utc so it works in summer and winter, only sunday 6pm goes on
  const { day, hour } = clockIn(now)
  if (day !== 0 || hour !== 18) return 'not sunday 6pm yet'
  const today = dateIn(now)
  const key = `recap:${today}`
  const { data: done } = await db.from('push_log').select('key').eq('key', key).maybeSingle()
  if (done) return 'already sent'

  // monday of this week, a week back from sunday is 6 days
  const monday = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10) - 6)).toISOString().slice(0, 10)
  const from = new Date(new Date(`${monday}T00:00:00Z`).getTime() + 8 * 3600_000).toISOString()

  const { data: moves } = await db.from('job_changes').select('to_status').gte('changed_at', from)
  const { data: work } = await db.from('assignments').select('submitted').gte('due_at', from).lt('due_at', new Date(new Date(from).getTime() + 7 * 86400_000).toISOString())
  const { data: eq } = await db.from('bot_equity').select('day, equity, spy_close').order('day', { ascending: true })

  // the bot and spy from the last close before monday to the latest one
  const rows = (eq ?? []).map(r => ({ day: String(r.day), equity: Number(r.equity), spy: Number(r.spy_close) }))
  const base = [...rows].reverse().find(r => r.day < monday) ?? rows[0]
  const last = rows[rows.length - 1]
  const ok = base && last && base !== last
  const change = (a: number, b: number) => (a ? (b / a - 1) * 100 : null)

  const push = recapPush({
    applied: (moves ?? []).filter(m => m.to_status === 'applied').length,
    interviews: (moves ?? []).filter(m => m.to_status === 'interview').length,
    moves: (moves ?? []).length,
    botPct: ok ? change(base.equity, last.equity) : null,
    spyPct: ok ? change(base.spy, last.spy) : null,
    schoolDue: (work ?? []).length,
    schoolDone: (work ?? []).filter(a => a.submitted).length,
  })
  // an empty week sends nothing
  if (!push) return 'empty week'
  await sendPush(db, { ...push, url: '/', tag: 'recap' })
  await db.from('push_log').upsert({ key, sent_at: now.toISOString() })
  return 'recap sent'
})
