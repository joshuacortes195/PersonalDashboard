// copies my job hunt from resumefit every 20 minutes, and pushes right away for an oa, interview or offer
import { cronJob } from '../_shared/runtime.ts'
import { sendPush } from '../_shared/push.ts'
import * as rf from '../_shared/resumefit.ts'
import { ALERT_STAGES, changeAlert, changeRow, POSTINGS_LOOKBACK_MS, postingRow, reviewAlert, reviewRow } from '../_shared/lib/jobs.ts'

cronJob('jobs', async db => {
  // picks up from the last good sync, or the last two weeks the first time
  const { data: last } = await db.from('sync_status').select('ran_at, ok').eq('source', 'jobs').maybeSingle()
  const since = last?.ok ? new Date(new Date(last.ran_at).getTime() - 5 * 60_000).toISOString() : new Date(Date.now() - 14 * 86400_000).toISOString()

  // postings go by the date posted, so always look back a week (or two the first time) to catch ones a list added late
  const postedSince = new Date(Math.min(new Date(since).getTime(), Date.now() - POSTINGS_LOOKBACK_MS)).toISOString()

  const [sum, feed, inbox] = await Promise.all([rf.summary(since), rf.postings(postedSince), rf.review()])

  // the stage counts and deadlines
  await db.from('job_summary').upsert({ id: 1, counts: sum.counts, deadlines: sum.deadlines ?? [], updated_at: new Date().toISOString() })

  // stage changes, kept once each
  if (sum.changes.length) await db.from('job_changes').upsert(sum.changes.map(changeRow), { onConflict: 'id', ignoreDuplicates: true })

  // new postings, without touching ones already pushed
  if (feed.postings.length) await db.from('postings').upsert(feed.postings.map(postingRow), { onConflict: 'id', ignoreDuplicates: true })

  // the review list is replaced, resumefit is the source of truth for it
  const keep = new Set(inbox.items.map(i => i.id))
  const { data: shown } = await db.from('review_items').select('id')
  const stale = (shown ?? []).map(r => r.id).filter(id => !keep.has(id))
  if (stale.length) await db.from('review_items').delete().in('id', stale)
  if (inbox.items.length) await db.from('review_items').upsert(inbox.items.map(reviewRow))

  // an oa, interview or offer gets its own push, once
  const { data: fresh } = await db.from('job_changes').select('id, title, company, to_status').eq('notified', false).in('to_status', ALERT_STAGES)
  for (const c of fresh ?? []) {
    await sendPush(db, { ...changeAlert(c), tag: `job-${c.id}` })
    await db.from('job_changes').update({ notified: true }).eq('id', c.id)
  }
  // emails resumefit put in review get one push between them, each one only ever counted once
  const { data: pushed } = inbox.items.length ? await db.from('push_log').select('key').in('key', inbox.items.map(i => `review:${i.id}`)) : { data: [] }
  const done = new Set((pushed ?? []).map(p => p.key))
  const unseen = inbox.items.filter(i => !done.has(`review:${i.id}`))
  if (unseen.length) {
    await sendPush(db, { ...reviewAlert(unseen.map(i => ({ subject: i.subject ?? null }))), tag: 'job-review' })
    await db.from('push_log').upsert(unseen.map(i => ({ key: `review:${i.id}`, sent_at: new Date().toISOString() })))
  }

  // anything else is marked seen so it never pushes later
  await db.from('job_changes').update({ notified: true }).eq('notified', false)

  return `${sum.changes.length} changes, ${feed.postings.length} postings, ${inbox.items.length} to review`
})
