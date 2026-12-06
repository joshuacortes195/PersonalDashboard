// after the bot's nightly run, one push for each big moment: ahead of spy, behind spy, or a new worst drop
import { cronJob } from '../_shared/runtime.ts'
import { sendPush } from '../_shared/push.ts'
import { milestones } from '../_shared/lib/milestones.ts'

cronJob('bot-milestones', async db => {
  const { data: rows } = await db.from('bot_equity').select('day, equity, spy_close').order('day', { ascending: true })
  const found = milestones((rows ?? []).map(r => ({ day: r.day, equity: Number(r.equity), spy_close: Number(r.spy_close) })))
  let sent = 0
  for (const m of found) {
    // the key has the day in it, so a rerun the same night never pushes twice
    const { data: done } = await db.from('push_log').select('key').eq('key', `bot:${m.key}`).maybeSingle()
    if (done) continue
    await sendPush(db, { title: m.title, body: m.body, url: '/?view=Markets', tag: 'bot' })
    await db.from('push_log').upsert({ key: `bot:${m.key}`, sent_at: new Date().toISOString() })
    sent++
  }
  return sent ? `${sent} milestone pushes` : 'nothing new'
})
