// talks to resumefit's dashboard api with the dashboard key
import { env, getJson, maybeEnv } from './runtime.ts'
import { fromTracker, type Posting, type ReviewItem, type Summary, type TrackerReply } from './lib/jobs.ts'

// where resumefit lives, the live site unless a secret says otherwise
const BASE = 'https://resumefit-three.vercel.app'

// a resumefit url with the base taken from the secrets
const url = (path: string) => new URL(path, maybeEnv('RESUMEFIT_URL') ?? BASE).toString()

// the rfd_ key from resumefit settings, saved as RESUMEFIT_KEY (RESUMEFIT_TOKEN still works)
const auth = () => ({ Authorization: `Bearer ${maybeEnv('RESUMEFIT_KEY') ?? env('RESUMEFIT_TOKEN')}` })

// counts per stage and the cards that changed stage since a time
export const summary = async (since: string): Promise<Summary> =>
  fromTracker(await getJson<TrackerReply>(url(`/api/dashboard/tracker?since=${encodeURIComponent(since)}`), { headers: auth() }))

// internships posted since a time, newest posting first
export const postings = (since: string) =>
  getJson<{ postings: Posting[] }>(url(`/api/dashboard/postings?since=${encodeURIComponent(since)}&limit=200`), { headers: auth() })

// resumefit has no email review list yet, so there's nothing to sort
export const review = async (): Promise<{ items: ReviewItem[] }> => ({ items: [] })

// filing or dismissing an email isn't in resumefit yet, so this says so instead of calling a route that isn't there
export const act = async (_id: string, _body: { action: 'assign'; jobId: string; status: string } | { action: 'dismiss' }): Promise<{ ok: boolean }> => {
  throw new Error('ResumeFit has no email review yet')
}
