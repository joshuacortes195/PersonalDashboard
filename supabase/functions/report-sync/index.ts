// the team sync workflow sends the weekly research reports here, and i get a push when a new one lands
import { admin, env, hasSecret, json } from '../_shared/runtime.ts'
import { isSyncKey } from '../_shared/lib/safe.ts'
import { sendPush } from '../_shared/push.ts'

type Report = { id?: string; title?: string; summary?: string; body?: string; week_of?: string }

Deno.serve(async req => {
  if (!hasSecret(req, env('SHIP_SECRET'))) return json({ ok: false }, 401)
  const body = (await req.json().catch(() => null)) as { project?: string; key?: string; items?: Report[] } | null
  if (!body?.project || !isSyncKey(body.key) || !Array.isArray(body.items)) return json({ ok: false, error: 'Missing project, key or items' }, 400)
  const db = admin()

  // keeps only reports with a proper date and some text
  const rows = body.items
    .filter(r => r.id && r.title && r.body && /^\d{4}-\d{2}-\d{2}$/.test(r.week_of ?? ''))
    .slice(0, 12)
    .map(r => ({
      id: `${body.key}:${r.id!.slice(0, 80)}`,
      project: body.project!.slice(0, 60),
      title: r.title!.slice(0, 160),
      summary: r.summary?.slice(0, 600) ?? null,
      body: r.body!.slice(0, 20_000),
      week_of: r.week_of!,
      updated_at: new Date().toISOString(),
    }))
  if (!rows.length) return json({ ok: true, added: 0 })

  // works out which ones are new before saving, so edits to an old report don't buzz my phone
  const { data: seen } = await db.from('reports').select('id').in('id', rows.map(r => r.id))
  const known = new Set((seen ?? []).map(r => r.id))
  const { error } = await db.from('reports').upsert(rows, { onConflict: 'id' })
  if (error) return json({ ok: false }, 500)
  const added = rows.filter(r => !known.has(r.id))

  // one push for the newest report, opening the ai desk page where it lives
  if (added.length) {
    const top = added.sort((a, b) => b.week_of.localeCompare(a.week_of))[0]
    await sendPush(db, { title: 'Weekly report is ready', body: top.title, url: '/?view=AI%20desk', tag: `report-${body.key}` })
  }
  return json({ ok: true, added: added.length })
})
