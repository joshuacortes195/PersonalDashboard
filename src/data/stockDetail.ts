// what the holding sheet shows for one stock: its price line, how far it moved over that line, and my gain
export type StockDetail = {
  line: number[] | null
  // percent change from the first close on the line to the latest price
  rangePct: number | null
  // average price paid per share
  avgCost: number | null
  gain: number | null
  gainPct: number | null
}

export function stockDetail(
  closes: number[] | undefined,
  price: number | null,
  quantity: number,
  costBasis: number | null,
): StockDetail {
  // today's live price goes on the end so the line matches the number in the table
  const line = closes && closes.length >= 2 ? (price != null ? [...closes.slice(0, -1), price] : closes) : null
  const first = line ? line[0] : null
  const rangePct = line && first && price != null ? ((price - first) / first) * 100 : null
  const avgCost = costBasis && quantity ? costBasis / quantity : null
  const value = price != null ? price * quantity : null
  const gain = value != null && costBasis ? value - costBasis : null
  const gainPct = gain != null && costBasis ? (gain / costBasis) * 100 : null
  return { line, rangePct, avgCost, gain, gainPct }
}
