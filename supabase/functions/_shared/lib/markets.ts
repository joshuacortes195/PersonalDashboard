// shapes market data from finnhub and alpha vantage into table rows

// finnhub's quote answer: current, change, percent, high, low, open, previous close
export type FinnhubQuote = { c: number; d: number | null; dp: number | null; h: number; l: number; o: number; pc: number }

// a quote row, or null when finnhub has nothing for the ticker (it answers zeros)
export function quoteRow(symbol: string, q: FinnhubQuote) {
  if (!q || !q.c) return null
  return {
    symbol,
    price: q.c,
    prev_close: q.pc || null,
    change_pct: q.dp ?? (q.pc ? ((q.c - q.pc) / q.pc) * 100 : null),
    updated_at: new Date().toISOString(),
  }
}

// small word lists for a rough headline mood, the nightly model uses a proper scorer
const GOOD = ['beat', 'beats', 'surge', 'surges', 'soar', 'soars', 'jump', 'jumps', 'rally', 'record', 'upgrade', 'upgraded', 'raises', 'growth', 'strong', 'bullish', 'gain', 'gains', 'tops', 'wins', 'approval', 'buyback']
const BAD = ['miss', 'misses', 'plunge', 'plunges', 'drop', 'drops', 'fall', 'falls', 'slump', 'downgrade', 'downgraded', 'cut', 'cuts', 'weak', 'bearish', 'loss', 'losses', 'lawsuit', 'probe', 'recall', 'layoffs', 'warns', 'decline', 'sinks']

// scores a headline from -1 to 1 by counting good and bad words
export function headlineSentiment(headline: string) {
  const words = headline.toLowerCase().match(/[a-z]+/g) ?? []
  let score = 0
  for (const w of words) {
    if (GOOD.includes(w)) score++
    if (BAD.includes(w)) score--
  }
  return Math.max(-1, Math.min(1, score / 2))
}

// finnhub's company news item
export type FinnhubNews = { id: number; headline: string; url: string; source: string; datetime: number; summary?: string }

// a news row with its sentiment
export function newsRow(symbol: string, n: FinnhubNews) {
  return {
    id: `${symbol}:${n.id}`,
    symbol,
    headline: n.headline,
    url: n.url,
    source: n.source,
    // a short summary, trimmed so one long one never bloats the table
    summary: n.summary?.trim() ? n.summary.trim().slice(0, 600) : null,
    sentiment: headlineSentiment(n.headline),
    published_at: new Date(n.datetime * 1000).toISOString(),
  }
}

// alpha vantage's daily series, newest 100 days, as close rows
export function historyRows(symbol: string, data: Record<string, unknown>) {
  const series = data['Time Series (Daily)'] as Record<string, Record<string, string>> | undefined
  if (!series) return []
  return Object.entries(series).map(([day, bar]) => ({ symbol, day, close: Number(bar['4. close']) }))
}

// true when alpha vantage answered with its "slow down" note instead of data
export function isRateLimited(data: Record<string, unknown>) {
  return 'Note' in data || 'Information' in data
}

// yyyy-mm-dd for a date, the format finnhub wants
export const ymd = (d: Date) => d.toISOString().slice(0, 10)
