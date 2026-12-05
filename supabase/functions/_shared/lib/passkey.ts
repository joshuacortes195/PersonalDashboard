// small checks the face id function leans on, kept here so they can be tested

// the sites allowed to use face id: the live one and my laptop while working on it
export function allowedOrigins(siteUrl: string): string[] {
  return [new URL(siteUrl).origin, 'http://localhost:5173']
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
