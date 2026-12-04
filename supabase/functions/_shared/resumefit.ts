// talks to resumefit's dashboard api with the dashboard token
import { env, getJson } from './runtime.ts'
import type { Posting, ReviewItem, Summary } from './lib/jobs.ts'

// a resumefit url with the base taken from the secrets
const url = (path: string) => new URL(path, env('RESUMEFIT_URL')).toString()
const auth = () => ({ Authorization: `Bearer ${env('RESUMEFIT_TOKEN')}` })

// counts per stage, stage changes and deadlines since a time
export const summary = (since: string) => getJson<Summary>(url(`/api/dash/summary?since=${encodeURIComponent(since)}`), { headers: auth() })

// new internship postings since a time
export const postings = (since: string) =>
  getJson<{ postings: Posting[] }>(url(`/api/dash/postings?since=${encodeURIComponent(since)}&limit=100`), { headers: auth() })

// emails waiting for me to sort
export const review = () => getJson<{ items: ReviewItem[] }>(url('/api/dash/review'), { headers: auth() })

// assigns an email to a card, or dismisses it
export const act = (id: string, body: { action: 'assign'; jobId: string; status: string } | { action: 'dismiss' }) =>
  getJson<{ ok: boolean }>(url(`/api/dash/review/${encodeURIComponent(id)}`), {
    method: 'POST',
    headers: { ...auth(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
