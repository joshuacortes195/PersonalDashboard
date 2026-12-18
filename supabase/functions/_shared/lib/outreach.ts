// shared checks for the linkedin drafts, the sync and the decide function both use these

// the four groups a draft can be in, the generator and the table both use the same names
export const GROUPS = ['applied', 'cbu', 'socal', 'bigtech'] as const

// where a draft can be, new is waiting on me
export const STATUSES = ['new', 'approved', 'skipped', 'sent'] as const
export type Status = (typeof STATUSES)[number]

// the longest note the table keeps, linkedin itself only takes 200 and the page warns past that
export const NOTE_MAX = 300

// how many drafts one batch can carry, the generator writes about five a day
export const ITEM_CAP = 20

// how many companies and profile links the sync hands back at most
export const COMPANY_CAP = 500
export const SEEN_CAP = 5000
// how many applied-to rows the sync reads at most before it stops paging
export const JOB_ROW_CAP = 5000

// the actions the decide function accepts
export const ACTIONS = ['approve', 'skip', 'sent'] as const
export type Action = (typeof ACTIONS)[number]

// the only moves allowed, each action says which states it can start from and where it lands
const MOVES: Record<Action, { from: readonly Status[]; to: Status }> = {
  // approve from approved only changes the saved note, the status stays approved
  approve: { from: ['new', 'approved'], to: 'approved' },
  skip: { from: ['new'], to: 'skipped' },
  sent: { from: ['new', 'approved'], to: 'sent' },
}

// the state a draft moves to, or null when that move isn't allowed from where it is
export function nextStatus(current: unknown, action: unknown): Status | null {
  // hasOwn so a made up action like "constructor" can't reach a prototype
  if (typeof action !== 'string' || !Object.hasOwn(MOVES, action)) return null
  const move = MOVES[action as Action]
  return typeof current === 'string' && (move.from as readonly string[]).includes(current) ? move.to : null
}

// a link that is https with no stray whitespace, kept in the normalized form the url parser gives
export function safeUrl(v: unknown, max = 500): string | null {
  if (typeof v !== 'string' || v.length > max || v !== v.trim()) return null
  let url: URL
  try {
    url = new URL(v)
  } catch {
    return null
  }
  return url.protocol === 'https:' ? url.href : null
}

// a profile link, only https on www.linkedin.com or linkedin.com. the same pattern the table checks
export function profileUrl(v: unknown): string | null {
  const href = safeUrl(v)
  return href && /^https:\/\/(www\.)?linkedin\.com\//.test(href) ? href : null
}

// a draft id is the date it was written and a slug, like 2026-12-18:jane-doe
export const isDraftId = (v: unknown): v is string => typeof v === 'string' && v.length <= 120 && /^\d{4}-\d{2}-\d{2}:[A-Za-z0-9][\w.-]{0,99}$/.test(v)

// marks a text field that was the wrong type or too long, so the draft can be dropped
const BAD = Symbol('bad')

// a text field: trimmed, control characters dropped, capped at max. missing is null, too long or the wrong type is BAD
function text(v: unknown, max: number): string | null | typeof BAD {
  if (v === undefined || v === null) return null
  if (typeof v !== 'string') return BAD
  const clean = v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim()
  if (!clean) return null
  return clean.length <= max ? clean : BAD
}

// true when a text field passed, so the type narrows to the real value
const good = (v: string | null | typeof BAD): v is string | null => v !== BAD

// one row as the table wants it
export type DraftRow = {
  id: string
  name: string
  title: string | null
  company: string | null
  location: string | null
  profile_url: string
  group_kind: (typeof GROUPS)[number]
  why: string | null
  sources: string[]
  note: string
  followup: string | null
}

// checks one drafted person, a bad text field or profile link drops just that person
export function cleanDraft(raw: unknown): DraftRow | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = text(r.name, 120)
  const title = text(r.title, 200)
  const company = text(r.company, 120)
  const location = text(r.location, 120)
  const why = text(r.why, 400)
  const note = text(r.note, NOTE_MAX)
  const followup = text(r.followup, 1000)
  if (!good(name) || !good(title) || !good(company) || !good(location) || !good(why) || !good(note) || !good(followup)) return null

  // the required parts: an id, a name, a note, a profile link and a known group
  const id = r.id
  const profile = profileUrl(r.profile_url)
  const group = r.group_kind
  if (!isDraftId(id) || !name || !note || !profile || !(GROUPS as readonly unknown[]).includes(group)) return null

  // links that don't pass are dropped, the rest of the draft still goes in
  const sources = Array.isArray(r.sources) ? r.sources.map(s => safeUrl(s)).filter((s): s is string => s !== null).slice(0, 5) : []
  return { id, name, title, company, location, profile_url: profile, group_kind: group as DraftRow['group_kind'], why, sources, note, followup }
}

// checks a whole batch, anything past the cap or failing a check is counted as rejected
export function cleanBatch(items: unknown[]): { rows: DraftRow[]; rejected: number } {
  const rows = items.slice(0, ITEM_CAP).map(cleanDraft).filter((r): r is DraftRow => r !== null)
  return { rows, rejected: items.length - rows.length }
}

// the decision the page sends: which draft, what to do, and the edited note when approving
export type Decision = { id: string; action: Action; note: string | null }

// checks the decide body, a note is only kept on approve and has to be real text under the cap
export function parseDecision(body: unknown): Decision | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  const id = b.id
  if (!isDraftId(id) || typeof b.action !== 'string' || !(ACTIONS as readonly string[]).includes(b.action)) return null
  const action = b.action as Action
  if (action !== 'approve') return { id, action, note: null }
  // no note sent keeps the one already saved, a note sent must be real text
  if (b.note === undefined || b.note === null) return { id, action, note: null }
  const note = text(b.note, NOTE_MAX)
  if (typeof note !== 'string') return null
  return { id, action, note }
}

// reads a table in pages of 1000 rows up to a cap, so the server's default row limit can't cut it short.
// the caller orders by id so the pages line up, and gets back the rows plus whether a page failed
export async function readPaged<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  cap: number,
  size = 1000,
): Promise<{ rows: T[]; error: boolean }> {
  const rows: T[] = []
  for (let from = 0; from < cap; from += size) {
    const to = Math.min(from + size, cap) - 1
    const { data, error } = await page(from, to)
    if (error) return { rows: [], error: true }
    const batch = data ?? []
    rows.push(...batch)
    // an empty page means there's nothing past it
    if (!batch.length) break
  }
  return { rows: rows.slice(0, cap), error: false }
}

// the companies i applied to, one per name, whitespace collapsed and sorted, with the cap applied
export function companiesFrom(rows: { company: string | null }[]): string[] {
  const names = new Set<string>()
  for (const r of rows) {
    const name = typeof r.company === 'string' ? r.company.replace(/\s+/g, ' ').trim().slice(0, 120) : ''
    if (name) names.add(name)
  }
  return [...names].sort((a, b) => a.localeCompare(b)).slice(0, COMPANY_CAP)
}
