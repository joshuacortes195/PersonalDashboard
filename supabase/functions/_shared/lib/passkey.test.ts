import { describe, expect, it } from 'vitest'
import { allowedOrigins, deviceLabel, isChallengeId, pickOrigin, readLoginTicket, signLoginTicket } from './passkey.ts'

const allowed = allowedOrigins('https://personaldashboard-rosy.vercel.app/')

// only my site and localhost can ask for face id
describe('pickOrigin', () => {
  it('takes the live site and uses its domain for the passkey', () => {
    expect(pickOrigin('https://personaldashboard-rosy.vercel.app', allowed)).toEqual({
      origin: 'https://personaldashboard-rosy.vercel.app',
      rpID: 'personaldashboard-rosy.vercel.app',
    })
  })

  it('only takes localhost when it is switched on', () => {
    expect(pickOrigin('http://localhost:5173', allowed)).toBeNull()
    const local = allowedOrigins('https://personaldashboard-rosy.vercel.app/', true)
    expect(pickOrigin('http://localhost:5173', local)?.rpID).toBe('localhost')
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

// login tickets carry the challenge signed, so they can't be faked, changed or used late
describe('login tickets', () => {
  const challenge = 'abcdefghijklmnopqrstuvwxyz012345'
  it('reads back a ticket it signed', async () => {
    const t = await signLoginTicket(challenge, 2_000_000_000_000, 'k1')
    expect(await readLoginTicket(t, 'k1', 1_900_000_000_000)).toEqual({ challenge, expiresAt: 2_000_000_000_000 })
  })
  it('refuses a ticket signed with another key, changed, or expired', async () => {
    const t = await signLoginTicket(challenge, 2_000_000_000_000, 'k1')
    expect(await readLoginTicket(t, 'k2', 1_900_000_000_000)).toBeNull()
    expect(await readLoginTicket(t.replace('abc', 'abd'), 'k1', 1_900_000_000_000)).toBeNull()
    expect(await readLoginTicket(t.replace('2000000000000', '2100000000000'), 'k1', 1_900_000_000_000)).toBeNull()
    expect(await readLoginTicket(t, 'k1', 2_100_000_000_000)).toBeNull()
    expect(await readLoginTicket('junk', 'k1')).toBeNull()
    expect(await readLoginTicket(42, 'k1')).toBeNull()
  })
})
