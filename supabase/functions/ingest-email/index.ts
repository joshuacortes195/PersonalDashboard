// the gmail script sends golfnow hot deal emails here
import { admin, env, hasSecret, json } from '../_shared/runtime.ts'
import { parseGolfDeal } from '../_shared/lib/golf.ts'

Deno.serve(async req => {
  if (!hasSecret(req, env('EMAIL_INGEST_SECRET'))) return json({ ok: false }, 401)
  const msg = (await req.json().catch(() => null)) as { messageId?: string; subject?: string; body?: string; receivedAt?: string } | null
  if (!msg?.messageId || !msg.subject) return json({ ok: false, error: 'Missing message' }, 400)

  const deal = parseGolfDeal(msg.subject, (msg.body ?? '').slice(0, 50_000))
  const db = admin()
  const { error } = await db.from('golf_deals').upsert({
    id: msg.messageId,
    course: deal.course,
    tee_time: deal.teeTime,
    price: deal.price,
    original_price: deal.originalPrice,
    url: deal.url,
    subject: msg.subject.slice(0, 300),
    received_at: msg.receivedAt ?? new Date().toISOString(),
  })
  if (error) return json({ ok: false }, 500)
  return json({ ok: true })
})
