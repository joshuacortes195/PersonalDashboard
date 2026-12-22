import { canAutoApply } from './auto-apply'

// what a pasted link turns into, company and role are best guesses and can be empty
export type PastedJob = { url: string; company: string; role: string }

// turns "senior-ml-intern" into "Senior Ml Intern"
const words = (s: string) =>
  s.replace(/[-_+]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, c => c.toUpperCase())

// hosts that put the company first in the path, like boards.greenhouse.io/acme/jobs/123
const BOARDS = /(^|\.)(greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|smartrecruiters\.com)$/

// the first thing that looks like a link in the pasted text, null when there isn't a safe one
export function parseJobLink(text: string): PastedJob | null {
  const hit = text.match(/https?:\/\/[^\s<>"']+/i)
  if (!hit) return null
  let u: URL
  try {
    u = new URL(hit[0])
  } catch {
    return null
  }
  // only https links with a real host can be sent on, and the link goes forward without tracking bits
  u.hash = ''
  if (!canAutoApply(u.toString())) return null
  const host = u.hostname.replace(/^www\./, '')
  const parts = u.pathname.split('/').filter(Boolean)

  let company: string
  let role = ''
  if (BOARDS.test(host) && parts[0]) {
    // the board's first path piece is the company
    company = words(decodeURIComponent(parts[0]))
  } else {
    // a company site, the name before the first dot, skipping job board words
    const labels = host.split('.')
    const name = labels.length > 2 && /^(careers|jobs|apply|boards)$/.test(labels[0]) ? labels[1] : labels[0]
    company = words(name)
  }
  // the last path piece with letters in it is usually the role slug, ids on their own are skipped
  const slug = [...parts].reverse().find(p => /[a-z]{3,}/i.test(p) && !/^(jobs?|careers?|apply|positions?|postings?|opening)$/i.test(p) && !/^[0-9a-f-]{24,}$/i.test(p))
  if (slug && words(decodeURIComponent(slug)) !== company) role = words(decodeURIComponent(slug.replace(/\.(html?|php)$/i, '')))
  return { url: u.toString(), company, role }
}
