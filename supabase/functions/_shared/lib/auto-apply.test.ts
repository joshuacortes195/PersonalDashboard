import { describe, expect, it } from 'vitest'
import { applyUrl, cleanText, failureFor, FALLBACK_MESSAGE, isDuplicate, LIST_CAP, parseAutoApply, requestsFrom, resumesFrom, URL_MAX, DUP_WINDOW_MS } from './auto-apply.ts'

// a good apply body, every test starts from this and changes one thing
const good = () => ({
  action: 'apply',
  url: 'https://boards.greenhouse.io/acme/jobs/123',
  title: 'Software Engineering Intern',
  company: 'Acme',
  resumeId: '3f2b8c1e-5d4a-4b7e-9a1f-2c3d4e5f6a7b',
})

// the list and resume actions only need the action word
describe('parseAutoApply', () => {
  it('takes the resumes and list actions on their own', () => {
    expect(parseAutoApply({ action: 'resumes' })).toEqual({ ok: true, value: { action: 'resumes' } })
    expect(parseAutoApply({ action: 'list' })).toEqual({ ok: true, value: { action: 'list' } })
  })

  // a good apply body comes back trimmed with the company kept
  it('accepts a good apply body and trims the text', () => {
    const res = parseAutoApply({ ...good(), title: '  Software Engineering Intern  ' })
    expect(res).toEqual({ ok: true, value: { action: 'apply', url: good().url, title: 'Software Engineering Intern', company: 'Acme', resumeId: good().resumeId } })
  })

  // company is optional, empty or missing becomes null
  it('lets company be missing or blank', () => {
    expect(parseAutoApply({ ...good(), company: undefined })).toMatchObject({ ok: true, value: { company: null } })
    expect(parseAutoApply({ ...good(), company: '   ' })).toMatchObject({ ok: true, value: { company: null } })
  })

  // no body or a body with no action is turned away
  it('refuses a missing body or a missing action', () => {
    expect(parseAutoApply(null)).toEqual({ ok: false, error: 'Missing action' })
    expect(parseAutoApply('apply')).toEqual({ ok: false, error: 'Missing action' })
    expect(parseAutoApply({})).toEqual({ ok: false, error: 'Pick a valid action' })
    expect(parseAutoApply({ action: 'delete' })).toEqual({ ok: false, error: 'Pick a valid action' })
  })

  // the link has to be https, short, and free of stray spaces
  it('refuses a link that is not https, too long or padded', () => {
    expect(parseAutoApply({ ...good(), url: 'http://boards.greenhouse.io/x' }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), url: 'javascript:alert(1)' }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), url: 'not a url' }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), url: `https://example.com/${'a'.repeat(URL_MAX)}` }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), url: ` ${good().url}` }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), url: 42 }).ok).toBe(false)
  })

  // the title is required and capped at 200
  it('needs a title of 200 characters or less', () => {
    expect(parseAutoApply({ ...good(), title: '   ' })).toEqual({ ok: false, error: 'Missing title' })
    expect(parseAutoApply({ ...good(), title: 'x'.repeat(201) }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), title: 'x'.repeat(200) }).ok).toBe(true)
  })

  // company past 200 is turned away, not cut
  it('refuses a company past 200 characters', () => {
    expect(parseAutoApply({ ...good(), company: 'x'.repeat(201) })).toEqual({ ok: false, error: 'The company is too long' })
  })

  // the resume id has to look like a uuid so nothing odd gets forwarded
  it('needs a uuid for the resume', () => {
    expect(parseAutoApply({ ...good(), resumeId: 'abc' }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), resumeId: undefined }).ok).toBe(false)
    expect(parseAutoApply({ ...good(), resumeId: '3f2b8c1e-5d4a-4b7e-9a1f-2c3d4e5f6a7b; drop' }).ok).toBe(false)
  })

  // control characters are dropped from the text before it goes on
  it('strips control characters from the title', () => {
    const res = parseAutoApply({ ...good(), title: 'Intern\u0007\u0000 role' })
    expect(res).toMatchObject({ ok: true, value: { title: 'Intern role' } })
  })
})

// the link check on its own
describe('applyUrl', () => {
  it('keeps a clean https link in its normal form', () => {
    expect(applyUrl('https://jobs.lever.co/acme/1')).toBe('https://jobs.lever.co/acme/1')
  })
  it('gives null for anything else', () => {
    expect(applyUrl('http://jobs.lever.co/acme/1')).toBeNull()
    expect(applyUrl(undefined)).toBeNull()
  })
})

// the resume list keeps only the rows that look right
describe('resumesFrom', () => {
  it('keeps the shaped fields and drops broken rows', () => {
    const rows = resumesFrom({
      resumes: [
        { id: 'a', name: 'SWE', isBase: true, updatedAt: '2026-12-18T00:00:00Z', secret: 'x' },
        { id: 7, name: 'bad id' },
        null,
        { id: 'b', name: 'ML-AI' },
      ],
    })
    expect(rows).toEqual([
      { id: 'a', name: 'SWE', isBase: true, updatedAt: '2026-12-18T00:00:00Z' },
      { id: 'b', name: 'ML-AI', isBase: false, updatedAt: null },
    ])
  })
  it('gives an empty list when the reply has no resumes', () => {
    expect(resumesFrom(null)).toEqual([])
    expect(resumesFrom({ resumes: 'nope' })).toEqual([])
  })
})

// the request list is newest first, capped, and leaves out unknown statuses
describe('requestsFrom', () => {
  it('sorts newest first, caps the count and drops unknown statuses', () => {
    const many = Array.from({ length: LIST_CAP + 5 }, (_, i) => ({
      id: `r${i}`, title: 'Intern', company: null, status: 'queued', message: null, createdAt: `2026-12-${String(i + 1).padStart(2, '0')}T00:00:00Z`, finishedAt: null,
    }))
    const rows = requestsFrom({ requests: [...many, { id: 'odd', title: 'x', status: 'weird' }] })
    expect(rows).toHaveLength(LIST_CAP)
    expect(rows[0].id).toBe(`r${LIST_CAP + 4}`)
  })
  it('shapes a row and cuts the message short', () => {
    const [row] = requestsFrom({ requests: [{ id: 'a', title: 'SWE', company: 'Acme', status: 'needs_review', message: 'm'.repeat(400), createdAt: '2026-12-18T00:00:00Z', finishedAt: null }] })
    expect(row.status).toBe('needs_review')
    expect(row.message).toHaveLength(300)
  })
})

// hosts that aren't public are turned away, the link has to point at a public site
describe('applyUrl host rules', () => {
  // user names and passwords in the link are refused
  it('refuses a link with a user name or password', () => {
    expect(applyUrl('https://user@boards.greenhouse.io/x')).toBeNull()
    expect(applyUrl('https://user:pw@boards.greenhouse.io/x')).toBeNull()
  })
  // localhost and the local or internal names are refused
  it('refuses localhost and local names', () => {
    expect(applyUrl('https://localhost/x')).toBeNull()
    expect(applyUrl('https://app.localhost/x')).toBeNull()
    expect(applyUrl('https://printer.local/x')).toBeNull()
    expect(applyUrl('https://wiki.internal/x')).toBeNull()
  })
  // a single word host has no dot so it's refused
  it('refuses a single label host', () => {
    expect(applyUrl('https://intranet/x')).toBeNull()
  })
  // private, loopback, link local and carrier addresses written as numbers are refused
  it('refuses private and loopback ip addresses', () => {
    for (const host of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.1', '192.168.1.1', '169.254.1.1', '100.64.0.1', '0.0.0.0']) {
      expect(applyUrl(`https://${host}/x`)).toBeNull()
    }
  })
  // ipv6 literals are refused
  it('refuses ipv6 literals', () => {
    expect(applyUrl('https://[::1]/x')).toBeNull()
  })
  // a public address and a normal name still pass
  it('keeps public addresses and normal names', () => {
    expect(applyUrl('https://8.8.8.8/x')).toBe('https://8.8.8.8/x')
    expect(applyUrl('https://172.32.0.1/x')).toBe('https://172.32.0.1/x')
    expect(applyUrl('https://jobs.ashbyhq.com/acme/1')).toBe('https://jobs.ashbyhq.com/acme/1')
  })
})

// text from resumefit is cleaned before it reaches the page
describe('cleanText', () => {
  // control characters become spaces, whitespace is squeezed and the text is capped
  it('strips control characters, squeezes spaces and caps the length', () => {
    expect(cleanText('bad\u0007 \n  text')).toBe('bad text')
    expect(cleanText('x'.repeat(300), 200)).toHaveLength(200)
  })
  it('gives null for empty or non text', () => {
    expect(cleanText('   ')).toBeNull()
    expect(cleanText(7)).toBeNull()
  })
})

// only the safe resumefit statuses keep their text, everything else gets the fallback
describe('failureFor', () => {
  it('passes the text of the safe statuses through', () => {
    expect(failureFor(429, { error: 'Daily limit reached' }, FALLBACK_MESSAGE)).toEqual({ status: 429, error: 'Daily limit reached' })
    expect(failureFor(403, { error: 'Auto apply is off' }, FALLBACK_MESSAGE)).toEqual({ status: 403, error: 'Auto apply is off' })
  })
  it('gives a fixed message for other statuses', () => {
    expect(failureFor(500, { error: 'stack trace here' }, FALLBACK_MESSAGE)).toEqual({ status: 502, error: FALLBACK_MESSAGE })
    expect(failureFor(418, null, FALLBACK_MESSAGE)).toEqual({ status: 502, error: FALLBACK_MESSAGE })
  })
  it('uses the fallback when a safe status has no text', () => {
    expect(failureFor(400, { error: 5 }, FALLBACK_MESSAGE)).toEqual({ status: 400, error: FALLBACK_MESSAGE })
  })
})

// a request already queued or running in the last day counts as a duplicate
describe('isDuplicate', () => {
  const now = Date.parse('2026-12-18T12:00:00Z')
  const row = (over: Partial<ReturnType<typeof requestsFrom>[number]> = {}) => ({
    id: 'r1', url: null, title: 'SWE Intern', company: 'Acme', status: 'queued' as const, message: null, createdAt: '2026-12-18T10:00:00Z', finishedAt: null, ...over,
  })
  const input = { url: 'https://boards.greenhouse.io/acme/jobs/1', title: 'SWE Intern', company: 'Acme' }

  // the same title and company queued recently is a duplicate, in any case
  it('catches the same title and company that is queued or running', () => {
    expect(isDuplicate([row()], input, now)).toBe(true)
    expect(isDuplicate([row({ status: 'running', title: 'swe intern', company: 'ACME' })], input, now)).toBe(true)
  })
  // a link match wins when resumefit sends the link
  it('matches on the link when there is one', () => {
    expect(isDuplicate([row({ url: input.url, title: 'Other', company: 'Other' })], input, now)).toBe(true)
    expect(isDuplicate([row({ url: 'https://boards.greenhouse.io/acme/jobs/2' })], input, now)).toBe(false)
  })
  // finished, old or unknown-time requests don't block a new one
  it('ignores finished requests and ones older than a day', () => {
    expect(isDuplicate([row({ status: 'applied' })], input, now)).toBe(false)
    expect(isDuplicate([row({ status: 'failed' })], input, now)).toBe(false)
    expect(isDuplicate([row({ createdAt: new Date(now - DUP_WINDOW_MS - 60_000).toISOString() })], input, now)).toBe(false)
    expect(isDuplicate([row({ createdAt: null })], input, now)).toBe(false)
  })
  // a different company or title is not a duplicate
  it('lets a different posting through', () => {
    expect(isDuplicate([row({ company: 'Other' })], input, now)).toBe(false)
    expect(isDuplicate([row({ title: 'ML Intern' })], input, now)).toBe(false)
  })
})

// the list shaping keeps the link for the duplicate check when resumefit sends one
describe('requestsFrom url', () => {
  it('keeps the link when it is there and null when it is not', () => {
    const [a, b] = requestsFrom({
      requests: [
        { id: 'a', url: 'https://x.example.com/1', title: 'SWE', status: 'queued', createdAt: '2026-12-18T00:00:00Z' },
        { id: 'b', title: 'ML', status: 'queued', createdAt: '2026-12-17T00:00:00Z' },
      ],
    })
    expect(a.url).toBe('https://x.example.com/1')
    expect(b.url).toBeNull()
  })
})
