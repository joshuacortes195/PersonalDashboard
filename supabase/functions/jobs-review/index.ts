// the page calls this when i assign or dismiss an email in the review list
import { admin, CORS, json, requireOwner } from '../_shared/runtime.ts'
import * as rf from '../_shared/resumefit.ts'

// the stages an email can be assigned to
const STAGES = new Set(['saved', 'applied', 'oa', 'interview', 'offer', 'rejected'])

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const db = admin()
  if (!(await requireOwner(req, db))) return json({ ok: false }, 401)

  const body = (await req.json().catch(() => null)) as { id?: string; action?: string; jobId?: string; status?: string } | null
  if (!body?.id || typeof body.id !== 'string') return json({ ok: false, error: 'Missing email id' }, 400)

  try {
    if (body.action === 'dismiss') {
      await rf.act(body.id, { action: 'dismiss' })
    } else if (body.action === 'assign' && body.jobId && body.status && STAGES.has(body.status)) {
      await rf.act(body.id, { action: 'assign', jobId: body.jobId, status: body.status })
    } else {
      return json({ ok: false, error: 'Unknown action' }, 400)
    }
    // gone from the list right away instead of waiting for the next sync
    await db.from('review_items').delete().eq('id', body.id)
    return json({ ok: true })
  } catch (err) {
    console.error('review action failed', err instanceof Error ? err.message : err)
    return json({ ok: false, error: 'ResumeFit did not answer' }, 502)
  }
})
