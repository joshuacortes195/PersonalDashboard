// checks for the auto apply function, the page's body is checked here before resumefit ever sees it

// the actions the function takes, each one is a call to resumefit
export type AutoApplyInput =
  | { action: 'resumes' | 'list' }
  | { action: 'apply'; url: string; title: string; company: string | null; resumeId: string }

// same limits resumefit checks on its side, so a long value fails here with a clear message
export const URL_MAX = 2000
export const NAME_MAX = 200

// a body is a link, a title and an id, this is plenty
export const BODY_CAP = 4_000

// how many of the last requests the list hands back to the page
export const LIST_CAP = 20

// how far back a queued or running request still counts as the same posting
export const DUP_WINDOW_MS = 24 * 3600_000

// where a request can be, the same words resumefit uses
export const STATUSES = ['queued', 'running', 'applied', 'needs_review', 'failed', 'canceled'] as const
export type ApplyStatus = (typeof STATUSES)[number]

// the only resumefit errors whose text is shown to the page, anything else gets a plain message
export const PASS_STATUSES = new Set([400, 403, 404, 429])

// what the page sees when resumefit fails in a way we don't pass on
export const FALLBACK_MESSAGE = 'ResumeFit had a problem, try again in a bit'

// what the page sees when a queue call fails after it may have gone through
export const UNCONFIRMED_MESSAGE = "Couldn't confirm it went through. Check the Auto Apply list before you try again."

// a resume id is a plain uuid
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// an ipv4 address written as four numbers, the parts are checked for the private ranges below
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

// true when the ipv4 address is loopback, private, link local, carrier nat or unspecified
function privateIpv4(host: string): boolean {
  const m = IPV4.exec(host)
  if (!m) return false
  const [a, b] = [Number(m[1]), Number(m[2])]
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
}

// a link that is https, no stray whitespace, under the length cap, and points at a public host
export function applyUrl(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > URL_MAX || v !== v.trim()) return null
  let url: URL
  try {
    url = new URL(v)
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  // no user name or password in the link
  if (url.username || url.password) return null
  const host = url.hostname.toLowerCase()
  // ipv6 literals are never a public posting, so they're turned away with the rest
  if (host.startsWith('[')) return null
  // a name with no dot is a local name like localhost or an intranet box
  if (!host.includes('.') || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return null
  // private and loopback addresses written as numbers
  if (privateIpv4(host)) return null
  return url.href
}

// a text field with control characters dropped and the ends trimmed, empty comes back as null
function clean(v: unknown, max: number): string | null | 'long' {
  if (typeof v !== 'string') return null
  const text = v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim()
  if (!text) return null
  return text.length <= max ? text : 'long'
}

// text from resumefit or elsewhere, control characters gone, whitespace squeezed and cut to max
export function cleanText(v: unknown, max = NAME_MAX): string | null {
  if (typeof v !== 'string') return null
  const text = v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return text ? text.slice(0, max) : null
}

// the result of checking a body, either the clean input or the message to send back
export type Parsed = { ok: true; value: AutoApplyInput } | { ok: false; error: string }

// checks the action and, for apply, the link, title, company and resume id
export function parseAutoApply(body: unknown): Parsed {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Missing action' }
  const b = body as Record<string, unknown>
  // resumes and list only need the action
  if (b.action === 'resumes' || b.action === 'list') return { ok: true, value: { action: b.action } }
  if (b.action !== 'apply') return { ok: false, error: 'Pick a valid action' }

  // the posting link has to be a public https link and short enough
  const url = applyUrl(b.url)
  if (!url) return { ok: false, error: 'The link has to be a public https link under 2000 characters' }

  // title is required, company is optional but still capped
  const title = clean(b.title, NAME_MAX)
  if (title === 'long') return { ok: false, error: 'The title is too long' }
  if (!title) return { ok: false, error: 'Missing title' }
  const company = clean(b.company, NAME_MAX)
  if (company === 'long') return { ok: false, error: 'The company is too long' }

  // the resume has to be a uuid so nothing odd gets forwarded
  if (typeof b.resumeId !== 'string' || !UUID.test(b.resumeId)) return { ok: false, error: 'Pick a resume' }
  return { ok: true, value: { action: 'apply', url, title, company, resumeId: b.resumeId } }
}

// the status and text to send back when resumefit answered with something other than a success
export function failureFor(status: number, body: unknown, fallback: string): { status: number; error: string } {
  // resumefit's own limits and refusals keep their text, everything else gets the fallback as a bad gateway
  if (!PASS_STATUSES.has(status)) return { status: 502, error: fallback }
  const text = cleanText((body as { error?: unknown } | null)?.error, 200)
  return { status, error: text ?? fallback }
}

// the resume list the page needs, only the fields it shows and only the ones that look right
export function resumesFrom(body: unknown) {
  const rows = (body as { resumes?: unknown } | null)?.resumes
  if (!Array.isArray(rows)) return []
  return rows
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
    .filter(r => typeof r.id === 'string' && typeof r.name === 'string')
    .map(r => ({ id: r.id as string, name: r.name as string, isBase: r.isBase === true, updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : null }))
}

// one request row as the function shapes it, the url is only there when resumefit sends it
export type ShapedRequest = {
  id: string
  url: string | null
  title: string
  company: string | null
  status: ApplyStatus
  message: string | null
  createdAt: string | null
  finishedAt: string | null
}

// the last requests, newest first and capped, with only the fields the tile shows
export function requestsFrom(body: unknown): ShapedRequest[] {
  const rows = (body as { requests?: unknown } | null)?.requests
  if (!Array.isArray(rows)) return []
  return rows
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
    .filter(r => typeof r.id === 'string' && typeof r.title === 'string' && STATUSES.includes(r.status as ApplyStatus))
    .map(r => ({
      id: r.id as string,
      url: typeof r.url === 'string' ? r.url : null,
      title: r.title as string,
      company: typeof r.company === 'string' ? r.company : null,
      status: r.status as ApplyStatus,
      message: cleanText(r.message, 300),
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : null,
      finishedAt: typeof r.finishedAt === 'string' ? r.finishedAt : null,
    }))
    // newest first, then capped so the page only gets the last few
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    .slice(0, LIST_CAP)
}

// true when the same posting is already queued or running within the last day
// matches on the link when resumefit sends one, otherwise on the title and company
export function isDuplicate(rows: ShapedRequest[], input: { url: string; title: string; company: string | null }, now: number): boolean {
  const same = (a: string | null, b: string | null) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase()
  return rows.some(r => {
    if (r.status !== 'queued' && r.status !== 'running') return false
    const t = r.createdAt ? Date.parse(r.createdAt) : NaN
    // a request with no usable time can't be placed in the window, so it doesn't count
    if (!(now - t <= DUP_WINDOW_MS)) return false
    if (r.url) return r.url === input.url
    return same(r.title, input.title) && same(r.company, input.company)
  })
}
