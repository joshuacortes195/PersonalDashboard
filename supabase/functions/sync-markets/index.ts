// quotes, news, earnings and daily closes for everything i hold or watch
import type { SupabaseClient } from '@supabase/supabase-js'
import { cronJob, env, getJson } from '../_shared/runtime.ts'
import { historyRows, isRateLimited, newsRow, quoteRow, ymd, type FinnhubNews, type FinnhubQuote } from '../_shared/lib/markets.ts'

const FINNHUB = 'https://finnhub.io/api/v1'

// every ticker on the dashboard: holdings, watchlist, and spy for comparing
async function symbols(db: SupabaseClient) {
  const [{ data: held }, { data: watched }] = await Promise.all([
    db.from('holdings').select('symbol'),
    db.from('watchlist').select('symbol'),
  ])
  const all = new Set(['SPY', ...(held ?? []).map(h => h.symbol), ...(watched ?? []).map(w => w.symbol)])
  // crypto and cash lines from the brokerage aren't stock tickers
  return [...all].filter(s => /^[A-Z.\-]{1,10}$/.test(s))
}

// waits a bit between calls to stay under the free limits
const pause = (ms: number) => new Promise(r => setTimeout(r, ms))

// latest prices, finnhub allows 60 calls a minute
async function quotes(db: SupabaseClient, list: string[]) {
  const key = env('FINNHUB_KEY')
  const rows = []
  for (const s of list.slice(0, 50)) {
    const q = await getJson<FinnhubQuote>(`${FINNHUB}/quote?symbol=${encodeURIComponent(s)}&token=${key}`)
    const row = quoteRow(s, q)
    if (row) rows.push(row)
    await pause(250)
  }
  if (rows.length) await db.from('quotes').upsert(rows)
  return `${rows.length} quotes`
}

// the last two days of headlines per ticker, and earnings in the next two weeks
async function news(db: SupabaseClient, list: string[]) {
  const key = env('FINNHUB_KEY')
  const today = new Date()
  const from = ymd(new Date(Date.now() - 2 * 86400_000))
  let count = 0
  for (const s of list.filter(s => s !== 'SPY').slice(0, 25)) {
    const items = await getJson<FinnhubNews[]>(`${FINNHUB}/company-news?symbol=${encodeURIComponent(s)}&from=${from}&to=${ymd(today)}&token=${key}`)
    const rows = items.slice(0, 15).map(n => newsRow(s, n))
    if (rows.length) await db.from('news').upsert(rows)
    count += rows.length
    await pause(500)
  }
  const cal = await getJson<{ earningsCalendar?: { symbol: string; date: string }[] }>(
    `${FINNHUB}/calendar/earnings?from=${ymd(today)}&to=${ymd(new Date(Date.now() + 14 * 86400_000))}&token=${key}`,
  )
  const mine = new Set(list)
  const earnings = (cal.earningsCalendar ?? []).filter(e => mine.has(e.symbol)).map(e => ({ symbol: e.symbol, report_date: e.date }))
  if (earnings.length) await db.from('earnings').upsert(earnings)
  return `${count} headlines, ${earnings.length} earnings dates`
}

// daily closes from alpha vantage, oldest first, 20 a day keeps under the 25 call limit
async function history(db: SupabaseClient, list: string[]) {
  const key = env('ALPHA_VANTAGE_KEY')
  const { data: latest } = await db.from('price_history').select('symbol, day').order('day', { ascending: false })
  const newest = new Map<string, string>()
  for (const r of latest ?? []) if (!newest.has(r.symbol)) newest.set(r.symbol, r.day)
  const todo = [...list].sort((a, b) => (newest.get(a) ?? '').localeCompare(newest.get(b) ?? '')).slice(0, 20)

  let done = 0
  for (const s of todo) {
    const data = await getJson<Record<string, unknown>>(`https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&outputsize=compact&symbol=${encodeURIComponent(s)}&apikey=${key}`)
    if (isRateLimited(data)) break
    const rows = historyRows(s, data)
    if (rows.length) await db.from('price_history').upsert(rows)
    done++
    // alpha vantage asks for no more than one call a second
    await pause(1500)
  }
  return `${done} histories`
}

cronJob('markets', async (db, body) => {
  const list = await symbols(db)
  if (body.task === 'news') return news(db, list)
  if (body.task === 'history') return history(db, list)
  return quotes(db, list)
})
