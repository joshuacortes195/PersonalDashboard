import { describe, expect, it } from 'vitest'
import { cleanBatch, cleanDraft, companiesFrom, isDraftId, ITEM_CAP, nextStatus, parseDecision, profileUrl, readPaged, safeUrl } from './outreach.ts'

// a draft the generator would write, every test starts from this and changes one thing
const good = () => ({
  id: '2026-12-18:jane-doe',
  name: 'Jane Doe',
  title: 'Software Engineer',
  company: 'Acme',
  location: 'Irvine, CA',
  profile_url: 'https://www.linkedin.com/in/jane-doe',
  group_kind: 'applied',
  why: 'applied to the swe intern role',
  sources: ['https://acme.example/jobs/1'],
  note: 'Hi Jane! I am Alex.',
  followup: 'Thanks for connecting, Jane!',
})

// only the moves on the list go through, everything else does nothing
describe('nextStatus', () => {
  // the allowed moves land where they should, approve from approved is a note update that stays approved
  it('allows new to approved, new to skipped, approved to sent, new to sent and approved to approved', () => {
    expect(nextStatus('new', 'approve')).toBe('approved')
    expect(nextStatus('new', 'skip')).toBe('skipped')
    expect(nextStatus('approved', 'sent')).toBe('sent')
    expect(nextStatus('new', 'sent')).toBe('sent')
    expect(nextStatus('approved', 'approve')).toBe('approved')
  })

  // a decided draft can't be moved back or sideways
  it('refuses every other move', () => {
    expect(nextStatus('approved', 'skip')).toBeNull()
    expect(nextStatus('skipped', 'approve')).toBeNull()
    expect(nextStatus('skipped', 'sent')).toBeNull()
    expect(nextStatus('sent', 'approve')).toBeNull()
    expect(nextStatus('sent', 'skip')).toBeNull()
  })

  // made up actions and states can't reach object prototypes or pass as text
  it('refuses unknown actions and bad states', () => {
    expect(nextStatus('new', 'constructor')).toBeNull()
    expect(nextStatus('new', 'toString')).toBeNull()
    expect(nextStatus('new', 'delete')).toBeNull()
    expect(nextStatus(null, 'approve')).toBeNull()
    expect(nextStatus('new', undefined)).toBeNull()
  })
})

// sources only need to be https, with no stray whitespace, and come back normalized
describe('safeUrl', () => {
  // https links pass and come back in the parser's form
  it('keeps https links and normalizes them', () => {
    expect(safeUrl('https://acme.example/jobs/1')).toBe('https://acme.example/jobs/1')
    expect(safeUrl('HTTPS://ACME.example/jobs/1')).toBe('https://acme.example/jobs/1')
    expect(safeUrl('https://acme.example')).toBe('https://acme.example/')
  })

  // plain http, other schemes, leading or trailing spaces and junk are refused
  it('refuses http, other schemes, whitespace and junk', () => {
    expect(safeUrl('http://acme.example/x')).toBeNull()
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl(' https://acme.example/x')).toBeNull()
    expect(safeUrl('https://acme.example/x ')).toBeNull()
    expect(safeUrl('https://acme.example/x\n')).toBeNull()
    expect(safeUrl('not a url')).toBeNull()
    expect(safeUrl(42)).toBeNull()
    expect(safeUrl(`https://acme.example/${'a'.repeat(600)}`)).toBeNull()
  })
})

// the profile link is https on www.linkedin.com or linkedin.com, nothing else
describe('profileUrl', () => {
  // the two real hosts pass, in the normalized form
  it('keeps the two linkedin hosts', () => {
    expect(profileUrl('https://www.linkedin.com/in/jane-doe')).toBe('https://www.linkedin.com/in/jane-doe')
    expect(profileUrl('https://linkedin.com/in/jane-doe')).toBe('https://linkedin.com/in/jane-doe')
    expect(profileUrl('HTTPS://WWW.LINKEDIN.COM/in/jane-doe')).toBe('https://www.linkedin.com/in/jane-doe')
    expect(profileUrl('https://linkedin.com')).toBe('https://linkedin.com/')
  })

  // lookalikes, subdomains, ports, logins, http and other hosts are all refused
  it('refuses everything else', () => {
    expect(profileUrl('http://www.linkedin.com/in/jane')).toBeNull()
    expect(profileUrl('https://linkedin.com.evil.example/in/jane')).toBeNull()
    expect(profileUrl('https://www.linkedin.com.evil.example/in/jane')).toBeNull()
    expect(profileUrl('https://m.linkedin.com/in/jane')).toBeNull()
    expect(profileUrl('https://linkedin.com:8443/in/jane')).toBeNull()
    expect(profileUrl('https://user@linkedin.com/in/jane')).toBeNull()
    expect(profileUrl('https://www.linkedin.co/in/jane')).toBeNull()
    expect(profileUrl('https://acme.example/linkedin.com')).toBeNull()
    expect(profileUrl(' https://www.linkedin.com/in/jane')).toBeNull()
    expect(profileUrl(null)).toBeNull()
  })
})

// a draft id is a date, a colon and a slug
describe('isDraftId', () => {
  it('takes date and slug ids only', () => {
    expect(isDraftId('2026-12-18:jane-doe')).toBe(true)
    expect(isDraftId('2026-12-18:')).toBe(false)
    expect(isDraftId('jane-doe')).toBe(false)
    expect(isDraftId('2026-12-18:jane doe')).toBe(false)
    expect(isDraftId(null)).toBe(false)
  })
})

// one drafted person, checked field by field
describe('cleanDraft', () => {
  // a complete draft comes back in the table shape, with the note trimmed
  it('keeps a good draft in the table shape', () => {
    const row = cleanDraft({ ...good(), note: '  Hi Jane!  ' })
    expect(row).toMatchObject({ id: '2026-12-18:jane-doe', profile_url: 'https://www.linkedin.com/in/jane-doe', group_kind: 'applied', note: 'Hi Jane!', sources: ['https://acme.example/jobs/1'] })
  })

  // a missing optional field is just null, not a reason to drop the draft
  it('allows missing optional fields', () => {
    const row = cleanDraft({ id: '2026-12-18:a', name: 'A', profile_url: 'https://www.linkedin.com/in/a', group_kind: 'cbu', note: 'hi' })
    expect(row).toMatchObject({ title: null, company: null, why: null, followup: null, sources: [] })
  })

  // a note over the cap, an unknown group or a http profile drops that one draft
  it('drops a draft that breaks a rule', () => {
    expect(cleanDraft({ ...good(), note: 'x'.repeat(301) })).toBeNull()
    expect(cleanDraft({ ...good(), note: '   ' })).toBeNull()
    expect(cleanDraft({ ...good(), group_kind: 'other' })).toBeNull()
    expect(cleanDraft({ ...good(), profile_url: 'http://www.linkedin.com/in/jane' })).toBeNull()
    expect(cleanDraft({ ...good(), profile_url: 'https://acme.example/people/jane' })).toBeNull()
    expect(cleanDraft({ ...good(), id: 'nope' })).toBeNull()
    expect(cleanDraft({ ...good(), name: 'x'.repeat(121) })).toBeNull()
    expect(cleanDraft({ ...good(), title: 42 })).toBeNull()
    expect(cleanDraft(null)).toBeNull()
  })

  // a bad source link is dropped on its own, and only five sources are kept
  it('drops bad source links and caps the list at five', () => {
    const row = cleanDraft({ ...good(), sources: ['javascript:1', 'https://a.example/1', 'https://a.example/2', 'https://a.example/3', 'https://a.example/4', 'https://a.example/5', 'https://a.example/6'] })
    expect(row?.sources).toEqual(['https://a.example/1', 'https://a.example/2', 'https://a.example/3', 'https://a.example/4', 'https://a.example/5'])
  })
})

// a batch keeps the good drafts and counts the rest, the cap is twenty
describe('cleanBatch', () => {
  // bad drafts are counted, good ones go on
  it('counts the rejected drafts', () => {
    const { rows, rejected } = cleanBatch([good(), { ...good(), group_kind: 'nope' }])
    expect(rows).toHaveLength(1)
    expect(rejected).toBe(1)
  })

  // anything past twenty is counted as rejected and never checked
  it('stops at the cap', () => {
    const many = Array.from({ length: ITEM_CAP + 3 }, (_, i) => ({ ...good(), id: `2026-12-18:p${i}` }))
    const { rows, rejected } = cleanBatch(many)
    expect(rows).toHaveLength(ITEM_CAP)
    expect(rejected).toBe(3)
  })
})

// the decide body: approve can carry the edited note, the other actions can't
describe('parseDecision', () => {
  // approve keeps the edited note, skip and sent drop any note they were sent
  it('keeps the note on approve only', () => {
    expect(parseDecision({ id: '2026-12-18:a', action: 'approve', note: ' hi there ' })).toEqual({ id: '2026-12-18:a', action: 'approve', note: 'hi there' })
    expect(parseDecision({ id: '2026-12-18:a', action: 'approve' })).toEqual({ id: '2026-12-18:a', action: 'approve', note: null })
    expect(parseDecision({ id: '2026-12-18:a', action: 'skip', note: 'x' })).toEqual({ id: '2026-12-18:a', action: 'skip', note: null })
    expect(parseDecision({ id: '2026-12-18:a', action: 'sent' })).toEqual({ id: '2026-12-18:a', action: 'sent', note: null })
  })

  // a bad id, an unknown action, an empty note or a note over the cap are all refused
  it('refuses bad bodies', () => {
    expect(parseDecision({ id: 'x', action: 'approve' })).toBeNull()
    expect(parseDecision({ id: '2026-12-18:a', action: 'delete' })).toBeNull()
    expect(parseDecision({ id: '2026-12-18:a', action: 'approve', note: '   ' })).toBeNull()
    expect(parseDecision({ id: '2026-12-18:a', action: 'approve', note: 'x'.repeat(301) })).toBeNull()
    expect(parseDecision({ id: '2026-12-18:a', action: 'approve', note: 5 })).toBeNull()
    expect(parseDecision(null)).toBeNull()
  })
})

// the companies i applied to, one entry per name
describe('companiesFrom', () => {
  // names are trimmed, repeats and blanks dropped, and the list comes back sorted
  it('dedupes, trims and sorts', () => {
    expect(companiesFrom([{ company: 'Zeta' }, { company: '  Acme  ' }, { company: 'Acme' }, { company: null }, { company: '   ' }, { company: 'Beta  Co' }])).toEqual(['Acme', 'Beta Co', 'Zeta'])
  })
})

// the sync reads in pages, so a server row limit can't cut the list short
describe('readPaged', () => {
  // a fake table of n rows that answers page requests the way the server does
  const table = (n: number) => (from: number, to: number) => {
    const data = Array.from({ length: Math.max(0, Math.min(to, n - 1) - from + 1) }, (_, i) => from + i)
    return Promise.resolve({ data, error: null })
  }

  // every row past the first page comes back, in order
  it('reads more than one page', async () => {
    const res = await readPaged(table(2500), 5000)
    expect(res.error).toBe(false)
    expect(res.rows).toHaveLength(2500)
    expect(res.rows[2499]).toBe(2499)
  })

  // the cap stops the reading, even when the table has more
  it('stops at the cap', async () => {
    const res = await readPaged(table(9000), 2000)
    expect(res.rows).toHaveLength(2000)
  })

  // a table exactly one page long still ends cleanly
  it('handles a table that is exactly one page', async () => {
    const res = await readPaged(table(1000), 5000)
    expect(res.rows).toHaveLength(1000)
  })

  // a failed page reports the error and returns nothing
  it('reports a failed page', async () => {
    const res = await readPaged(() => Promise.resolve({ data: null, error: new Error('down') }), 5000)
    expect(res).toEqual({ rows: [], error: true })
  })
})
