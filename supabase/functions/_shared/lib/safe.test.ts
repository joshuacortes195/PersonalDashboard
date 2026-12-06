import { describe, expect, it } from 'vitest'
import { githubLink, isSyncKey } from './safe.ts'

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
