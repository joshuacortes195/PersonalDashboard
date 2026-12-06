// the ship workflows on github call this when a change goes live or needs me, it logs it and pings my phone
import { admin, env, hasSecret, json } from '../_shared/runtime.ts'
import { sendPush } from '../_shared/push.ts'
import { githubLink } from '../_shared/lib/safe.ts'
import { isSha } from '../_shared/lib/ships.ts'

type Ship = { id?: string; project?: string; title?: string; summary?: string; status?: string; link?: string; sha?: string }

Deno.serve(async req => {
  if (!hasSecret(req, env('SHIP_SECRET'))) return json({ ok: false }, 401)
  const ship = (await req.json().catch(() => null)) as Ship | null
  if (!ship?.id || !ship.project || !ship.title || (ship.status !== 'shipped' && ship.status !== 'waiting')) {
    return json({ ok: false, error: 'Missing id, project, title or status' }, 400)
  }

  // one row per change, so a waiting change flips to shipped in place
  const db = admin()
  const { error } = await db.from('ships').upsert({
    id: ship.id.slice(0, 200),
    project: ship.project.slice(0, 60),
    title: ship.title.slice(0, 200),
    summary: ship.summary?.slice(0, 2000) ?? null,
    status: ship.status,
    // only github links get saved, the page turns this into a tap target
    link: githubLink(ship.link),
    updated_at: new Date().toISOString(),
    // the commit a waiting change was tested at, the go button only ever ships that one.
    // any new report clears an old go, so a branch that moved has to be approved again
    sha: ship.status === 'waiting' && isSha(ship.sha) ? ship.sha : null,
    approved_at: null,
    dispatched_at: null,
  })
  if (error) return json({ ok: false }, 500)

  // the push that lands on my phone, tapping it opens the overview where the log lives
  const sent = await sendPush(db, {
    title: ship.status === 'shipped' ? `Shipped · ${ship.project}` : `Needs you · ${ship.project}`,
    body: ship.title.slice(0, 140),
    url: '/',
    tag: `ship-${ship.id}`,
  })
  return json({ ok: true, sent })
})
