// the team sync workflow posts the linkedin drafts here, and gets back the companies i applied to and the profiles already drafted
import { admin, env, hasSecret, json } from '../_shared/runtime.ts'
import { isSyncKey, readJson } from '../_shared/lib/safe.ts'
import { sendPush } from '../_shared/push.ts'
import { cleanBatch, companiesFrom, JOB_ROW_CAP, readPaged, SEEN_CAP } from '../_shared/lib/outreach.ts'

// the biggest batch we read, twenty drafts is far under this
const BODY_CAP = 100_000

Deno.serve(async req => {
  if (req.method !== 'POST') return json({ ok: false }, 405)
  // its own secret, the private outreach repo holds it and nothing else does
  if (!hasSecret(req, env('OUTREACH_SECRET'))) return json({ ok: false }, 401)
  const body = (await readJson(req, BODY_CAP)) as { key?: unknown; items?: unknown } | null
  if (!body || !isSyncKey(body.key) || !Array.isArray(body.items)) return json({ ok: false, error: 'Missing key or items' }, 400)
  const db = admin()

  // checks every drafted person, keeps the good ones and counts the rest
  const { rows, rejected } = cleanBatch(body.items)

  // adds only ids it hasn't seen, so a draft i already approved or skipped is never overwritten
  let added: { name: string }[] = []
  if (rows.length) {
    const { data, error } = await db.from('outreach_drafts').upsert(rows, { onConflict: 'id', ignoreDuplicates: true }).select('name')
    if (error) return json({ ok: false }, 500)
    added = data ?? []
  }

  // one push for the whole batch, the names of the first few people in it
  if (added.length) {
    const n = added.length
    const first = added.slice(0, 3).map(a => a.name.split(' ')[0]).join(', ')
    await sendPush(db, {
      title: `${n} ${n === 1 ? 'person' : 'people'} to reach out to today`,
      body: n > 3 ? `${first} and ${n - 3} more` : first,
      url: '/?view=Jobs',
      tag: `outreach-${new Date().toISOString().slice(0, 10)}`,
    })
  }

  // the companies i applied to, from the tracker cards that moved past saved. job_changes is pruned at 60 days, so this is the last 60 days only
  // read in pages so the default row limit can't cut the list short
  const moves = await readPaged(
    (from, to) => db.from('job_changes').select('company').neq('to_status', 'saved').not('company', 'is', null).order('id').range(from, to),
    JOB_ROW_CAP,
  )
  if (moves.error) return json({ ok: false }, 500)

  // every profile already drafted, so the generator can skip them
  const drafts = await readPaged(
    (from, to) => db.from('outreach_drafts').select('profile_url').order('id').range(from, to),
    SEEN_CAP,
  )
  if (drafts.error) return json({ ok: false }, 500)

  return json({
    ok: true,
    added: added.length,
    rejected,
    companies: companiesFrom(moves.rows),
    seen: drafts.rows.map(d => d.profile_url),
  })
})
