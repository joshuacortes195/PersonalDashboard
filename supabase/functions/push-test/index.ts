// sends a test push so i can check alerts work on my phone
import { admin, CORS, json, requireOwner } from '../_shared/runtime.ts'
import { sendPush } from '../_shared/push.ts'

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const db = admin()
  if (!(await requireOwner(req, db))) return json({ ok: false }, 401)
  const sent = await sendPush(db, { title: 'josh.hq', body: 'Alerts are working.', url: '/', tag: 'test' })
  return json({ ok: true, sent })
})
