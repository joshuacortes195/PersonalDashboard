// the page calls this from the auto apply tiles: list resumes, queue a posting, or read the last requests
import { admin, CORS, json, requireOwner } from '../_shared/runtime.ts'
import { readJsonSized } from '../_shared/lib/safe.ts'
import { BODY_CAP, FALLBACK_MESSAGE, failureFor, isDuplicate, parseAutoApply, requestsFrom, resumesFrom, UNCONFIRMED_MESSAGE, type AutoApplyInput } from '../_shared/lib/auto-apply.ts'
import { applyCall } from '../_shared/resumefit.ts'

// the apply path: check resumefit's list first so the same posting isn't queued twice, then send it
async function queue(input: Extract<AutoApplyInput, { action: 'apply' }>) {
  // the duplicate check is its own step, a failure here means nothing was sent yet
  let list: Awaited<ReturnType<typeof applyCall>>
  try {
    list = await applyCall('GET', '/api/dashboard/apply')
  } catch (err) {
    console.error('auto-apply list', err instanceof Error ? err.message : 'failed')
    return json({ ok: false, error: "Couldn't check for a duplicate, try again in a bit" }, 502)
  }
  if (list.status < 200 || list.status >= 300) {
    const bad = failureFor(list.status, list.body, "Couldn't check for a duplicate, try again in a bit")
    return json({ ok: false, error: bad.error }, bad.status)
  }
  // the same posting already queued or running in the last day stops here
  if (isDuplicate(requestsFrom(list.body), input, Date.now())) return json({ ok: false, error: 'Already queued' }, 409)

  // the send itself, a timeout or a bad answer here may still have queued it, so the page is told to check the list
  let reply: Awaited<ReturnType<typeof applyCall>>
  try {
    reply = await applyCall('POST', '/api/dashboard/apply', { url: input.url, title: input.title, company: input.company ?? undefined, resumeId: input.resumeId })
  } catch (err) {
    console.error('auto-apply send', err instanceof Error ? err.message : 'failed')
    return json({ ok: false, error: UNCONFIRMED_MESSAGE }, 502)
  }
  if (reply.status < 200 || reply.status >= 300) {
    const bad = failureFor(reply.status, reply.body, UNCONFIRMED_MESSAGE)
    return json({ ok: false, error: bad.error }, bad.status)
  }
  const id = typeof reply.body?.id === 'string' ? reply.body.id : null
  if (!id) return json({ ok: false, error: UNCONFIRMED_MESSAGE }, 502)
  return json({ ok: true, id, status: typeof reply.body?.status === 'string' ? reply.body.status : 'queued' })
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'POST') return json({ ok: false }, 405)
  const db = admin()
  if (!(await requireOwner(req, db))) return json({ ok: false }, 401)

  // reads the body, a body past the cap gets its own message
  const { tooBig, value } = await readJsonSized(req, BODY_CAP)
  if (tooBig) return json({ ok: false, error: 'Request too large' }, 413)

  // checks the action and the fields before anything goes to resumefit
  const parsed = parseAutoApply(value)
  if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400)
  const input = parsed.value
  if (input.action === 'apply') return queue(input)

  try {
    // the list and resume reads go straight to resumefit
    const reply = await applyCall('GET', input.action === 'resumes' ? '/api/dashboard/resumes' : '/api/dashboard/apply')

    // a bad answer from resumefit keeps its text only when it's one of the safe statuses
    if (reply.status < 200 || reply.status >= 300) {
      const bad = failureFor(reply.status, reply.body, FALLBACK_MESSAGE)
      return json({ ok: false, error: bad.error }, bad.status)
    }

    // only the shaped fields go back to the page
    if (input.action === 'resumes') return json({ ok: true, resumes: resumesFrom(reply.body) })
    return json({ ok: true, requests: requestsFrom(reply.body) })
  } catch (err) {
    // the real reason stays in the logs, the page just hears resumefit is unreachable
    console.error('auto-apply', err instanceof Error ? err.message : 'failed')
    return json({ ok: false, error: FALLBACK_MESSAGE }, 502)
  }
})
