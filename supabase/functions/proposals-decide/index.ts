// approves or skips one of the team's pitches when i tap a button on the dashboard
import { admin, CORS, json, requireOwner } from '../_shared/runtime.ts'

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const db = admin()
  if (!(await requireOwner(req, db))) return json({ ok: false }, 401)
  const body = (await req.json().catch(() => null)) as { id?: string; status?: string } | null
  if (!body?.id || (body.status !== 'approved' && body.status !== 'skipped')) return json({ ok: false, error: 'Missing id or status' }, 400)

  // only a pitch that's still waiting can be decided, so a double tap can't flip it back
  const { data, error } = await db
    .from('proposals')
    .update({ status: body.status, decided_at: new Date().toISOString() })
    .eq('id', body.id)
    .eq('status', 'new')
    .select('id')
  if (error) return json({ ok: false }, 500)
  return json({ ok: true, changed: (data ?? []).length })
})
