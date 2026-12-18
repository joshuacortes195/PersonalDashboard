// the page calls this when i approve, skip or mark one of the linkedin drafts sent
import { admin, CORS, json, requireOwner } from '../_shared/runtime.ts'
import { readJson } from '../_shared/lib/safe.ts'
import { nextStatus, parseDecision } from '../_shared/lib/outreach.ts'

// a decide body is a few words and a note, this is plenty
const BODY_CAP = 4_000

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'POST') return json({ ok: false }, 405)
  const db = admin()
  if (!(await requireOwner(req, db))) return json({ ok: false }, 401)

  // checks the id, the action and the note before touching anything
  const decision = parseDecision(await readJson(req, BODY_CAP))
  if (!decision) return json({ ok: false, error: 'Missing id or a valid action' }, 400)

  // works out the move from the state the row is in now, a move that isn't allowed does nothing
  const { data: current, error: readErr } = await db.from('outreach_drafts').select('status').eq('id', decision.id).maybeSingle()
  if (readErr) return json({ ok: false }, 500)
  const to = current ? nextStatus(current.status, decision.action) : null
  if (!current || !to) return json({ ok: true, changed: 0 })

  // an approved draft that gets approved again only takes a new note, its status and decided time stay put
  const patch: Record<string, unknown> = current.status === to ? {} : { status: to, decided_at: new Date().toISOString() }
  if (decision.note !== null) patch.note = decision.note
  if (!Object.keys(patch).length) return json({ ok: true, changed: 0 })

  // only writes when the row is still in the state we just read, so a double tap can't move it twice
  const { data, error } = await db.from('outreach_drafts').update(patch).eq('id', decision.id).eq('status', current.status).select('id')
  if (error) return json({ ok: false }, 500)
  return json({ ok: true, changed: (data ?? []).length })
})
