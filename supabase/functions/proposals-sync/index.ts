// the team sync workflows on github send new pitches here and get back what i decided on the old ones
import { admin, env, hasSecret, json } from '../_shared/runtime.ts'
import { isSyncKey } from '../_shared/lib/safe.ts'
import { sendPush } from '../_shared/push.ts'

type Pitch = { id?: string; title?: string; pitch?: string; why?: string; size?: string }

Deno.serve(async req => {
  if (!hasSecret(req, env('SHIP_SECRET'))) return json({ ok: false }, 401)
  const body = (await req.json().catch(() => null)) as { project?: string; key?: string; items?: Pitch[] } | null
  if (!body?.project || !isSyncKey(body.key) || !Array.isArray(body.items)) return json({ ok: false, error: 'Missing project, key or items' }, 400)
  const db = admin()

  // adds pitches it hasn't seen yet, never touches ones i already decided on
  const rows = body.items
    .filter(p => p.id && p.title && p.pitch)
    .slice(0, 50)
    .map(p => ({
      id: `${body.key}:${p.id!.slice(0, 80)}`,
      project: body.project!.slice(0, 60),
      slug: p.id!.slice(0, 80),
      title: p.title!.slice(0, 160),
      pitch: p.pitch!.slice(0, 1200),
      why: p.why?.slice(0, 1200) ?? null,
      size: ['small', 'medium', 'large'].includes(p.size ?? '') ? p.size : null,
    }))
  let added: { title: string }[] = []
  if (rows.length) {
    const { data, error } = await db.from('proposals').upsert(rows, { onConflict: 'id', ignoreDuplicates: true }).select('title')
    if (error) return json({ ok: false }, 500)
    added = data ?? []
  }

  // one push for whatever is new, so a batch doesn't buzz my phone five times
  if (added.length) {
    await sendPush(db, {
      title: `New idea${added.length > 1 ? 's' : ''} · ${body.project}`,
      body: added.length > 1 ? `${added[0].title} and ${added.length - 1} more` : added[0].title,
      url: '/',
      tag: `proposals-${body.key}`,
    })
  }

  // hands back every decision for this repo so the workflow can queue the approved ones,
  // with the wording i actually saw, so a pitch edited in the notes afterwards can't swap it
  const { data: decisions } = await db.from('proposals').select('slug, status, title, pitch').like('id', `${body.key}:%`).neq('status', 'new')
  return json({ ok: true, added: added.length, decisions: decisions ?? [] })
})
