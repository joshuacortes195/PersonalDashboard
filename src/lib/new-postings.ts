import type { Posting } from '../data/types'

// below this resumefit itself treats a job as not for me, same floor as its job search
export const FIT_FLOOR = 20

// the postings the list shows, anything under the floor is left out
export const listed = (postings: Posting[]) => postings.filter(p => (p.match ?? 0) >= FIT_FLOOR)

// true when a posting showed up after the last time i opened the jobs page
export const isNewSince = (p: Posting, since: number) => new Date(p.postedAt).getTime() > since

// how many listed postings are new, this is the number on the jobs tab
export const countNew = (postings: Posting[], since: number) => listed(postings).filter(p => isNewSince(p, since)).length

// postings sitting longer than about three weeks get dimmed in the list
export const STALE_DAYS = 21

// true when a posting has been up past the stale cutoff, bad dates count as fresh
export const isStale = (p: Posting, now: number) => {
  const age = now - new Date(p.postedAt).getTime()
  return Number.isFinite(age) && age > STALE_DAYS * 86400_000
}
