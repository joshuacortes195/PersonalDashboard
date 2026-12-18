import { describe, expect, it } from 'vitest'
import { githubLink, isSyncKey, readJson } from './safe.ts'

// repo keys can't sneak in lookup wildcards
describe('isSyncKey', () => {
  it('takes plain repo names and refuses wildcards or junk', () => {
    expect(isSyncKey('stock-predictor')).toBe(true)
    expect(isSyncKey('PersonalDashboard')).toBe(true)
    expect(isSyncKey('%')).toBe(false)
    expect(isSyncKey('a_b')).toBe(false)
    expect(isSyncKey('a%b')).toBe(false)
    expect(isSyncKey('')).toBe(false)
    expect(isSyncKey(42)).toBe(false)
  })
})

// ship links only ever point at github
describe('githubLink', () => {
  it('keeps github links and drops everything else', () => {
    expect(githubLink('https://github.com/joshuacortes195/PersonalDashboard/commit/abc')).toBe('https://github.com/joshuacortes195/PersonalDashboard/commit/abc')
    expect(githubLink('javascript:alert(1)')).toBeNull()
    expect(githubLink('http://github.com/x')).toBeNull()
    expect(githubLink('https://github.com.evil.example/x')).toBeNull()
    expect(githubLink('https://evil.example/github.com')).toBeNull()
    expect(githubLink(null)).toBeNull()
  })
})

// request bodies are read with a cap, too big or not json comes back as null
describe('readJson', () => {
  // a small json body comes back parsed
  it('parses a body under the cap', async () => {
    const req = new Request('https://x.test', { method: 'POST', body: '{"id":"a"}' })
    expect(await readJson(req, 100)).toEqual({ id: 'a' })
  })

  // a body past the cap is cut off and given back as null
  it('gives null for a body over the cap', async () => {
    const req = new Request('https://x.test', { method: 'POST', body: JSON.stringify({ big: 'x'.repeat(500) }) })
    expect(await readJson(req, 100)).toBeNull()
  })

  // text that isn't json, or no body at all, comes back as null
  it('gives null for junk or an empty body', async () => {
    expect(await readJson(new Request('https://x.test', { method: 'POST', body: 'not json' }), 100)).toBeNull()
    expect(await readJson(new Request('https://x.test', { method: 'POST' }), 100)).toBeNull()
  })
})
