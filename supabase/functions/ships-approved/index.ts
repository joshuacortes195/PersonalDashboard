// team sync on github asks this for the changes i tapped go on, each one is handed out only once
import { admin, env, hasSecret, json } from '../_shared/runtime.ts'
import { isSyncKey } from '../_shared/lib/safe.ts'
import { GO_WINDOW_MS, isSha } from '../_shared/lib/ships.ts'

Deno.serve(async req => {
  if (!hasSecret(req, env('SHIP_SECRET'))) return json({ ok: false }, 401)
  const body = (await req.json().catch(() => null)) as { key?: unknown } | null
  // the repo name, which can't hold a like wildcard
  if (!isSyncKey(body?.key)) return json({ ok: false, error: 'Bad key' }, 400)
  const key = body.key

  // claims every fresh go for this repo in one step, so two syncs can't both start the same ship
  const since = new Date(Date.now() - GO_WINDOW_MS).toISOString()
  const { data, error } = await admin()
    .from('ships')
    .update({ dispatched_at: new Date().toISOString() })
    .like('id', `${key}:improve/%`)
    .eq('status', 'waiting')
    .is('dispatched_at', null)
    .gte('approved_at', since)
    .select('id, sha')
  if (error) return json({ ok: false }, 500)

  // the branch and the exact commit i was shown
  const go = (data ?? [])
    .filter(r => isSha(r.sha))
    .map(r => ({ branch: String(r.id).slice(key.length + 1), sha: r.sha }))
  return json({ ok: true, go })
})
