import { describe, expect, it } from 'vitest'
import { allowedOrigins, deviceLabel, isChallengeId, pickOrigin } from './passkey.ts'

const allowed = allowedOrigins('https://personaldashboard-rosy.vercel.app/')

// only my site and localhost can ask for face id
describe('pickOrigin', () => {
  it('takes the live site and uses its domain for the passkey', () => {
    expect(pickOrigin('https://personaldashboard-rosy.vercel.app', allowed)).toEqual({
      origin: 'https://personaldashboard-rosy.vercel.app',
      rpID: 'personaldashboard-rosy.vercel.app',
    })
  })

  it('takes localhost while working on it', () => {
    expect(pickOrigin('http://localhost:5173', allowed)?.rpID).toBe('localhost')
  })

  it('turns away any other site, a lookalike, or nothing at all', () => {
    expect(pickOrigin('https://evil.example', allowed)).toBeNull()
    expect(pickOrigin('https://personaldashboard-rosy.vercel.app.evil.example', allowed)).toBeNull()
    expect(pickOrigin('http://personaldashboard-rosy.vercel.app', allowed)).toBeNull()
    expect(pickOrigin(null, allowed)).toBeNull()
    expect(pickOrigin('not a url', allowed)).toBeNull()
  })
})

// challenge ids have to look like real ids before they're looked up
describe('isChallengeId', () => {
  it('accepts a uuid and refuses anything else', () => {
    expect(isChallengeId('3f2b8c1e-9a4d-4e6f-b1c2-7d8e9f0a1b2c')).toBe(true)
    expect(isChallengeId('3f2b8c1e')).toBe(false)
    expect(isChallengeId("' or 1=1")).toBe(false)
    expect(isChallengeId(42)).toBe(false)
  })
})

// device names get cleaned and cut short
describe('deviceLabel', () => {
  it('keeps a plain name and drops odd characters', () => {
    expect(deviceLabel('iPhone')).toBe('iPhone')
    expect(deviceLabel('<b>Mac</b>')).toBe('bMacb')
    expect(deviceLabel('x'.repeat(100))).toHaveLength(40)
    expect(deviceLabel('')).toBeNull()
    expect(deviceLabel(undefined)).toBeNull()
  })
})
