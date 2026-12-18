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

// reads a request body as json and says whether it was too big, stops reading once it's past max bytes
export async function readJsonSized(req: Request, max: number): Promise<{ tooBig: boolean; value: unknown }> {
  // no body at all counts as nothing to read
  const reader = req.body?.getReader()
  if (!reader) return { tooBig: false, value: null }
  const chunks: Uint8Array[] = []
  let size = 0
  // reads chunk by chunk, so a huge body is cut off before it fills memory
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return { tooBig: true, value: null }
    }
    chunks.push(value)
  }
  // joins the chunks back into one string, then parses it
  const all = new Uint8Array(size)
  let offset = 0
  for (const c of chunks) {
    all.set(c, offset)
    offset += c.byteLength
  }
  try {
    return { tooBig: false, value: JSON.parse(new TextDecoder().decode(all)) }
  } catch {
    return { tooBig: false, value: null }
  }
}

// reads a request body as json, gives null for too big or not json
export async function readJson(req: Request, max: number): Promise<unknown> {
  return (await readJsonSized(req, max)).value
}
