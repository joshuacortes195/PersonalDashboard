// small checks the face id function leans on, kept here so they can be tested

// the sites allowed to use face id: the live one, plus my laptop only when that's switched on
export function allowedOrigins(siteUrl: string, allowLocal = false): string[] {
  return allowLocal ? [new URL(siteUrl).origin, 'http://localhost:5173'] : [new URL(siteUrl).origin]
}

// matches the page asking against the allowed sites, the passkey is tied to that site's domain
export function pickOrigin(origin: string | null, allowed: string[]): { origin: string; rpID: string } | null {
  if (!origin) return null
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return null
  }
  if (!allowed.includes(url.origin)) return null
  return { origin: url.origin, rpID: url.hostname }
}

// true for a real challenge id, so junk never reaches the database
export const isChallengeId = (id: unknown): id is string =>
  typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)

// a short label for the device, like "iPhone", from what the page sends
export function deviceLabel(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const clean = raw.replace(/[^\w .()-]/g, '').trim().slice(0, 40)
  return clean || null
}

// signs a value with the server key so the page can hold it without being able to change it
async function sign(value: string, key: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(`passkey-login:${key}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(value)))
  return btoa(String.fromCharCode(...mac)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// packs a login challenge and when it runs out into a signed ticket, nothing gets saved until it's used
export async function signLoginTicket(challenge: string, expiresAt: number, key: string) {
  const body = `${challenge}.${expiresAt}`
  return `${body}.${await sign(body, key)}`
}

// opens a ticket back up, null when it was tampered with, expired or isn't one
export async function readLoginTicket(ticket: unknown, key: string, now = Date.now()) {
  if (typeof ticket !== 'string' || ticket.length > 400) return null
  const parts = ticket.split('.')
  if (parts.length !== 3) return null
  const [challenge, exp, mac] = parts
  if (!/^[\w-]{16,200}$/.test(challenge) || !/^\d{10,15}$/.test(exp)) return null
  const want = await sign(`${challenge}.${exp}`, key)
  // compares every character so the check takes the same time either way
  let diff = want.length ^ mac.length
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ (mac.charCodeAt(i) || 0)
  if (diff !== 0 || Number(exp) < now) return null
  return { challenge, expiresAt: Number(exp) }
}
