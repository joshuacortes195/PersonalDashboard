import type { SupabaseClient } from '@supabase/supabase-js'
import type { Posting } from '../data/types'

// a resume i have in resumefit, only the parts the sheet shows
export type Resume = { id: string; name: string; isBase: boolean; updatedAt: string | null }

// where a queued posting can be, the same words resumefit uses
export type ApplyStatus = 'queued' | 'running' | 'applied' | 'needs_review' | 'failed' | 'canceled'

// one auto apply request as the status list shows it
export type ApplyRequest = { id: string; title: string; company: string | null; status: ApplyStatus; message: string | null; createdAt: string | null; finishedAt: string | null }

// what the queue button sends for one posting
export type ApplyInput = { url: string; title: string; company: string | null; resumeId: string }

// the three things the page can ask for, the live one calls the edge function and the sample one fakes it
export type AutoApplyClient = {
  resumes(): Promise<Resume[]>
  queue(input: ApplyInput): Promise<{ id: string; status: string }>
  requests(): Promise<ApplyRequest[]>
}

// the shape of one call to the edge function, the supabase client fits this
export type Invoke = (body: object) => Promise<{ data: unknown; error: unknown }>

// shown when the edge function can't be reached and didn't say why
const FALLBACK = "Couldn't reach auto apply, try again"

// the words for each status chip
export const STATUS_LABEL: Record<ApplyStatus, string> = {
  queued: 'queued',
  running: 'applying',
  applied: 'applied',
  needs_review: 'needs you',
  failed: 'failed',
  canceled: 'canceled',
}

// lowercase with hyphens and underscores turned into spaces, so "CV Robotics", "cv-robotics" and "cv_robotics" compare equal
const norm = (s: string) => s.trim().toLowerCase().replace(/[-_\s]+/g, ' ')

// the longest name, title or company the function takes, same as the server
const TEXT_MAX = 200

// true when a posting link is https on a host with a dot, the only kind auto apply can send
export function canAutoApply(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname.includes('.') && !u.username && !u.password
  } catch {
    return false
  }
}

// the resume whose name matches the posting's best resume, null when there's no match
export function bestResumeId(resumes: Resume[], name: string | null): string | null {
  if (!name) return null
  const want = norm(name)
  return resumes.find(r => norm(r.name) === want)?.id ?? null
}

// reads the text resumefit sent back when the edge function answered with an error
async function errorText(error: unknown): Promise<string> {
  // supabase keeps the raw response on the error when the function said no
  const res = (error as { context?: unknown } | null)?.context
  if (res instanceof Response) {
    const body = (await res.json().catch(() => null)) as { error?: unknown } | null
    if (typeof body?.error === 'string') return body.error
  }
  return FALLBACK
}

// one call through the edge function, throws the message when it failed
async function call(invoke: Invoke, body: object): Promise<Record<string, unknown>> {
  const { data, error } = await invoke(body)
  if (error) throw new Error(await errorText(error))
  const reply = data as { ok?: boolean; error?: string } | null
  if (!reply?.ok) throw new Error(typeof reply?.error === 'string' ? reply.error : FALLBACK)
  return reply as Record<string, unknown>
}

// cuts a text field to the function's cap, so a long name is shortened here and never sent over the limit
const cap = (s: string | null | undefined) => (s ?? '').slice(0, TEXT_MAX)

// the real client, every call goes through the auto-apply edge function
export function invokeClient(invoke: Invoke): AutoApplyClient {
  return {
    // resume names are capped on the way in, so a long one can't break the picker
    resumes: async () =>
      (((await call(invoke, { action: 'resumes' })).resumes ?? []) as Resume[]).map(r => ({ ...r, name: cap(r.name) })),
    queue: async input => {
      const reply = await call(invoke, { action: 'apply', ...input, title: cap(input.title), company: input.company ? cap(input.company) : null })
      return { id: String(reply.id), status: String(reply.status) }
    },
    // titles and companies are capped the same way for the status list
    requests: async () =>
      (((await call(invoke, { action: 'list' })).requests ?? []) as ApplyRequest[]).map(r => ({ ...r, title: cap(r.title), company: r.company ? cap(r.company) : null })),
  }
}

// fake resumes named like the sample postings, so the best pick lands on one
export const SAMPLE_RESUMES: Resume[] = [
  { id: '6b1f0c2a-1d3e-4f5a-8b7c-9d0e1f2a3b4c', name: 'SWE', isBase: true, updatedAt: '2026-12-10T12:00:00Z' },
  { id: '7c2e1d3b-2e4f-4a6b-9c8d-0e1f2a3b4c5d', name: 'CV-Robotics', isBase: false, updatedAt: '2026-12-08T12:00:00Z' },
  { id: '8d3f2e4c-3f5a-4b7c-8d9e-1f2a3b4c5d6e', name: 'ML-AI', isBase: false, updatedAt: '2026-12-05T12:00:00Z' },
  { id: '9e4a3f5d-4a6b-4c8d-9e0f-2a3b4c5d6e7f', name: 'Backend', isBase: false, updatedAt: '2026-12-01T12:00:00Z' },
]

// sample requests at a few times so the status list has something to show
const sampleNow = () => Date.now()
const SAMPLE_REQUESTS: ApplyRequest[] = [
  { id: 'sample-1', title: 'Software Engineering Intern', company: '[Company]', status: 'applied', message: null, createdAt: new Date(sampleNow() - 86400_000).toISOString(), finishedAt: new Date(sampleNow() - 86000_000).toISOString() },
  { id: 'sample-2', title: 'Robotics Software Intern', company: '[Company]', status: 'needs_review', message: 'The form has a file upload ResumeFit could not fill.', createdAt: new Date(sampleNow() - 3600_000 * 5).toISOString(), finishedAt: null },
  { id: 'sample-3', title: 'Machine Learning Intern', company: '[Company]', status: 'failed', message: 'The page changed before the form loaded.', createdAt: new Date(sampleNow() - 3600_000 * 26).toISOString(), finishedAt: null },
]

// a short pause so the pending state can be seen in sample mode
const pause = (ms: number) => new Promise(r => setTimeout(r, ms))

// the sample client, fake resumes and requests and a queue that only pretends
export const sampleClient: AutoApplyClient = {
  resumes: async () => {
    await pause(300)
    return structuredClone(SAMPLE_RESUMES)
  },
  queue: async () => {
    await pause(500)
    return { id: `sample-${Date.now()}`, status: 'queued' }
  },
  requests: async () => {
    await pause(300)
    return structuredClone(SAMPLE_REQUESTS)
  },
}

// the real client on the signed in supabase client, the sample one when there's no database
export function makeAutoApply(db: SupabaseClient | null): AutoApplyClient {
  return db ? invokeClient(body => db.functions.invoke('auto-apply', { body })) : sampleClient
}

// queues one posting and says whether it went through, the error text is the one resumefit sent
export async function queueApply(client: AutoApplyClient, input: ApplyInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const { id } = await client.queue(input)
    return { ok: true, id }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : FALLBACK }
  }
}

// the inputs the sheet sends for one posting
export const applyInputFor = (p: Posting, resumeId: string): ApplyInput => ({
  url: p.url,
  title: p.role.slice(0, TEXT_MAX),
  company: p.company ? p.company.slice(0, TEXT_MAX) : null,
  resumeId,
})
