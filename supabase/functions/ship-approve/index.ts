// marks a waiting change as approved when i tap go on the dashboard, github picks it up on its next team sync
import { admin, CORS, json, requireOwner } from '../_shared/runtime.ts'
import { GO_WINDOW_MS } from '../_shared/lib/ships.ts'

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const db = admin()
  if (!(await requireOwner(req, db))) return json({ ok: false }, 401)
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null
  if (typeof body?.id !== 'string' || !body.id || body.id.length > 200) return json({ ok: false, error: 'Missing id' }, 400)

  // only a change that's still waiting and has a tested commit, and a second tap inside the window does nothing
  const stale = new Date(Date.now() - GO_WINDOW_MS).toISOString()
  const { data, error } = await db
    .from('ships')
    .update({ approved_at: new Date().toISOString(), dispatched_at: null })
    .eq('id', body.id)
    .eq('status', 'waiting')
    .not('sha', 'is', null)
    .or(`approved_at.is.null,approved_at.lt."${stale}"`)
    .select('id')
  if (error) return json({ ok: false }, 500)
  return json({ ok: true, changed: (data ?? []).length })
})
