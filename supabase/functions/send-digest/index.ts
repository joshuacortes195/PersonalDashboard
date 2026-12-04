// twice a day, one push for any new postings at 85% fit or better
import { cronJob } from '../_shared/runtime.ts'
import { sendPush } from '../_shared/push.ts'
import { digestAlert, STRONG_FIT } from '../_shared/lib/jobs.ts'

cronJob('digest', async db => {
  const { data: strong } = await db.from('postings').select('id, title, company, fit').eq('notified', false).gte('fit', STRONG_FIT)
  // weaker postings never push, so they're marked done too
  await db.from('postings').update({ notified: true }).eq('notified', false).or(`fit.lt.${STRONG_FIT},fit.is.null`)
  if (!strong?.length) return 'nothing strong'
  await sendPush(db, { ...digestAlert(strong), tag: 'postings' })
  await db.from('postings').update({ notified: true }).in('id', strong.map(p => p.id))
  await db.from('push_log').upsert({ key: 'postings-digest', sent_at: new Date().toISOString() })
  return `${strong.length} strong postings sent`
})
