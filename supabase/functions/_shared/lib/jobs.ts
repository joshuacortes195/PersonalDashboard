// shapes resumefit's dashboard api answers into rows, and decides what's worth a push

export type Status = 'saved' | 'applied' | 'oa' | 'interview' | 'offer' | 'rejected'

export type Summary = {
  counts: Partial<Record<Status, number>>
  changes: { jobId: string; title: string; company?: string | null; from?: string | null; to: string; at: string; source?: string }[]
  deadlines: { jobId: string; title: string; company?: string | null; kind: string; type?: string; dueAt: string }[]
}

// what resumefit's /api/dashboard/tracker sends back
export type TrackerReply = {
  counts: Partial<Record<Status, number>>
  changes: { jobId: string; title: string; company?: string | null; from?: string | null; to: string; source?: string; changedAt: string }[]
  deadlines?: { jobId: string; title: string; company?: string | null; kind: string; type?: string; dueAt: string }[]
  since: string
}

// turns resumefit's tracker reply into the summary the sync saves, deadlines are its upcoming interviews and oa due dates
export function fromTracker(reply: TrackerReply): Summary {
  return {
    counts: reply.counts,
    changes: reply.changes.map(c => ({ jobId: c.jobId, title: c.title, company: c.company ?? null, from: c.from ?? null, to: c.to, at: c.changedAt, source: c.source ?? 'manual' })),
    deadlines: (reply.deadlines ?? []).map(d => ({ jobId: d.jobId, title: d.title, company: d.company ?? null, kind: d.kind, type: d.type, dueAt: d.dueAt })),
  }
}

// how far back each sync asks for postings. resumefit picks them by the date they were posted,
// and a list can add a job days after that, so every run looks back a week and the ids keep it from doubling up
export const POSTINGS_LOOKBACK_MS = 7 * 86400_000

export type Posting = {
  id: string
  title: string
  company: string
  location?: string | null
  url: string
  postedAt?: string | null
  source?: string | null
  fit?: number | null
  bestResume?: { id: string; name: string } | null
}

export type ReviewItem = {
  id: string
  from?: string | null
  subject: string
  snippet?: string | null
  receivedAt?: string | null
  guess?: unknown
}

// stage changes that are worth waking my phone for
export const ALERT_STAGES: Status[] = ['oa', 'interview', 'offer', 'rejected']

// the fit a posting needs to make the twice a day push
export const STRONG_FIT = 65

// a tracker change as a row, the id makes the same change land only once
export function changeRow(c: Summary['changes'][number]) {
  return {
    id: `${c.jobId}:${c.to}:${c.at}`,
    job_id: c.jobId,
    title: c.title,
    company: c.company ?? null,
    from_status: c.from ?? null,
    to_status: c.to,
    source: c.source ?? null,
    changed_at: c.at,
  }
}

// a posting as a row
export function postingRow(p: Posting) {
  return {
    id: p.id,
    title: p.title,
    company: p.company,
    location: p.location ?? null,
    url: p.url,
    source: p.source ?? null,
    fit: p.fit == null ? null : Math.round(p.fit),
    best_resume: p.bestResume?.name ?? null,
    posted_at: p.postedAt ?? null,
  }
}

// a review email as a row
export function reviewRow(r: ReviewItem) {
  return {
    id: r.id,
    sender: r.from ?? null,
    subject: r.subject,
    snippet: r.snippet ?? null,
    received_at: r.receivedAt ?? null,
    guess: r.guess ?? null,
  }
}

// the push text for a stage change, like "Interview: Robotics Intern at Acme"
export function changeAlert(c: { title: string; company: string | null; to_status: string }) {
  const where = c.company ? `${c.title} at ${c.company}` : c.title
  // a rejection gets a calmer line than the good news
  if (c.to_status === 'rejected') return { title: c.company ? `Update from ${c.company}` : 'Application update', body: `${where} moved on without me, card moved to rejected`, url: '/?view=Jobs' }
  const stage = { oa: 'Online assessment', interview: 'Interview', offer: 'Offer' }[c.to_status] ?? c.to_status
  return { title: `${stage}!`, body: where, url: '/?view=Jobs' }
}

// one push for job emails resumefit wasn't sure about, so they don't sit in the review list unseen
export function reviewAlert(items: { subject: string | null }[]) {
  const first = items[0]?.subject ?? 'A job email'
  return {
    title: items.length === 1 ? 'A job email needs a look' : `${items.length} job emails need a look`,
    body: items.length === 1 ? first : `${first} and ${items.length - 1} more`,
    url: '/?view=Jobs',
  }
}

// one push for a batch of strong postings
export function digestAlert(postings: { title: string; company: string; fit: number | null }[]) {
  const top = [...postings].sort((a, b) => (b.fit ?? 0) - (a.fit ?? 0))
  const first = top[0]
  const more = top.length - 1
  return {
    title: `${top.length} strong new posting${top.length === 1 ? '' : 's'}`,
    body: `${first.title} at ${first.company} (${first.fit}%)${more ? ` and ${more} more` : ''}`,
    url: '/?view=Jobs',
  }
}
