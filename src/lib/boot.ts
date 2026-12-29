// waits for what the opening needs, so it plays in one go instead of stopping to load. never longer than the limit
export async function ready(fonts: string[], also: Promise<unknown>[] = [], limitMs = 2500) {
  const all = Promise.allSettled([...fonts.map((f) => document.fonts?.load(f)), ...also])
  await Promise.race([all, new Promise((go) => window.setTimeout(go, limitMs))])
}
