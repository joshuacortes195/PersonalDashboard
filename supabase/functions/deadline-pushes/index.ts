// at 8pm my time, one push listing what is due tomorrow: assignments, online assessments and interviews
import { cronJob } from '../_shared/runtime.ts'
import { sendPush } from '../_shared/push.ts'
import { deadlineAlert, dueTomorrow, hourIn, tomorrowWindow, type Due } from '../_shared/lib/deadlines.ts'

cronJob('deadline-pushes', async db => {
  const now = new Date()
  // the schedule fires at both 3 and 4 utc so it works in summer and winter, only the 8pm one goes on
  if (hourIn(now) !== 20) return 'not 8pm yet'
  const { day, start, end } = tomorrowWindow(now)
  const key = `deadlines:${day}`
  const { data: done } = await db.from('push_log').select('key').eq('key', key).maybeSingle()
  if (done) return 'already sent'

  const { data: work } = await db.from('assignments').select('title, due_at').eq('submitted', false).gte('due_at', start.toISOString()).lte('due_at', end.toISOString())
  const { data: sum } = await db.from('job_summary').select('deadlines').maybeSingle()
  const items: Due[] = [
    ...(work ?? []).map(a => ({ kind: 'school' as const, title: a.title, at: a.due_at })),
    ...((sum?.deadlines ?? []) as { kind: string; title: string; company?: string | null; dueAt: string }[])
      .filter(d => d.kind === 'oa' || d.kind === 'interview')
      .map(d => ({ kind: d.kind as 'oa' | 'interview', title: d.company ? `${d.title} at ${d.company}` : d.title, at: d.dueAt })),
  ]
  const tomorrow = dueTomorrow(items, now)
  // a quiet night sends nothing
  if (!tomorrow.length) return 'nothing due tomorrow'
  await sendPush(db, { ...deadlineAlert(tomorrow), tag: 'deadlines' })
  await db.from('push_log').upsert({ key, sent_at: now.toISOString() })
  return `${tomorrow.length} due tomorrow`
})
