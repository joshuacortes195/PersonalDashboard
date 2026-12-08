// today's percent move for a stock, or null when there's no quote yet
export function dayMove(price: number | null, prevClose: number | null): number | null {
  return price != null && prevClose ? ((price - prevClose) / prevClose) * 100 : null
}

// biggest mover first (up or down), stocks with no quote go last, ties keep their order
export function byBiggestMove<T extends { price: number | null; prevClose: number | null }>(items: T[]): T[] {
  const size = (i: T) => {
    const m = dayMove(i.price, i.prevClose)
    return m == null ? -1 : Math.abs(m)
  }
  return items
    .map((item, idx) => ({ item, idx, s: size(item) }))
    .sort((a, b) => b.s - a.s || a.idx - b.idx)
    .map(x => x.item)
}
