// small input checks the sync functions share

// repo keys look like "stock-predictor", never anything that could act as a wildcard in a lookup
export const isSyncKey = (key: unknown): key is string => typeof key === 'string' && /^[a-z0-9.-]{1,60}$/i.test(key)

// only keeps links that go to a page on github over https, anything else is dropped
export function githubLink(link: unknown): string | null {
  if (typeof link !== 'string' || link.length > 500) return null
  try {
    const url = new URL(link)
    return url.protocol === 'https:' && url.hostname === 'github.com' ? url.href : null
  } catch {
    return null
  }
}
