import { describe, expect, it } from 'vitest'
import { buildDashboard, type Tables } from './build'

// a database with nothing in it
const empty = (): Tables => ({
  job_summary: [], job_changes: [], postings: [], review_items: [], holdings: [], account_balances: [], watchlist: [], quotes: [],
  price_history: [], news: [], earnings: [], signals: [], bot_equity: [], bot_orders: [], calendar_events: [], assignments: [],
  activities: [], golf_deals: [], sync_status: [],
})

describe('buildDashboard', () => {
  // an empty database still gives a dashboard with zeros
  it('handles an empty database', () => {
    const d = buildDashboard(empty())
    expect(d.pipeline).toEqual({ saved: 0, applied: 0, oa: 0, interview: 0, offer: 0, rejected: 0 })
    expect(d.totalValue).toBeNull()
    expect(d.bot.botPct).toBeNull()
  })

  // the same stock in two accounts shows once, priced with the live quote
  it('adds holdings across accounts', () => {
    const t = empty()
    t.holdings = [
      { symbol: 'NVDA', quantity: 2, price: 170, market_value: 340, cost_basis: 200 },
      { symbol: 'NVDA', quantity: 1, price: 170, market_value: 170, cost_basis: 150 },
    ]
    t.quotes = [{ symbol: 'NVDA', price: 180, prev_close: 175 }]
    const [h] = buildDashboard(t).holdings
    expect(h).toMatchObject({ ticker: 'NVDA', quantity: 3, price: 180, prevClose: 175, marketValue: 540, costBasis: 350 })
  })

  // watchlist leaves out anything i already own
  it('keeps the watchlist to stocks i do not own', () => {
    const t = empty()
    t.holdings = [{ symbol: 'AMD', quantity: 1, price: 150 }]
    t.watchlist = [{ symbol: 'AMD' }, { symbol: 'PLTR' }]
    expect(buildDashboard(t).watchlist.map(w => w.ticker)).toEqual(['PLTR'])
  })

  // only the newest signal per ticker is kept
  it('keeps the newest signal', () => {
    const t = empty()
    t.signals = [
      { symbol: 'NVDA', as_of: '2026-12-02', horizon: '1w', prob_up: 0.5, threshold: 0.6, action: 'hold', summary: 'old' },
      { symbol: 'NVDA', as_of: '2026-12-03', horizon: '1w', prob_up: 0.62, threshold: 0.6, action: 'buy', summary: 'new' },
    ]
    expect(buildDashboard(t).signals).toEqual([expect.objectContaining({ summary: 'new', horizonDays: 5, action: 'buy' })])
  })

  // the paper bot is compared to spy from its first day
  it('compares the bot to spy', () => {
    const t = empty()
    t.bot_equity = [{ day: '2026-12-03', equity: 102_000, spy_close: 606 }, { day: '2026-12-01', equity: 100_000, spy_close: 600 }]
    expect(buildDashboard(t).bot).toMatchObject({ botPct: 2, spyPct: 1, since: '2026-12-01', equity: 102_000 })
  })

  // deadlines mix job and school ones, soonest first, and skip finished work
  it('orders deadlines', () => {
    const t = empty()
    const now = Date.parse('2026-12-04T12:00:00Z')
    t.job_summary = [{ counts: {}, deadlines: [{ kind: 'oa', title: 'SWE Intern', company: 'Acme', dueAt: '2026-12-08T00:00:00Z' }] }]
    t.assignments = [
      { id: 'a', title: 'HW', course: 'EGR 325', due_at: '2026-12-05T07:59:00Z', submitted: false },
      { id: 'b', title: 'Done', course: 'EGR 325', due_at: '2026-12-05T06:00:00Z', submitted: true },
    ]
    const d = buildDashboard(t, now).deadlines
    expect(d.map(x => x.detail)).toEqual(['EGR 325 · HW', 'Acme · SWE Intern'])
    expect(d[1].title).toBe('OA due')
    expect(d[0]).toMatchObject({ name: 'HW', course: 'EGR 325', kind: 'school' })
  })

  // an interview from resumefit is labeled with its own kind of round
  it('labels interview deadlines', () => {
    const t = empty()
    const now = Date.parse('2026-12-04T12:00:00Z')
    t.job_summary = [{ counts: {}, deadlines: [
      { kind: 'interview', type: 'Phone screen', title: 'ML Intern', company: 'Globex', dueAt: '2026-12-06T17:00:00Z' },
      { kind: 'interview', title: 'SWE Intern', company: 'Acme', dueAt: '2026-12-07T17:00:00Z' },
    ] }]
    expect(buildDashboard(t, now).deadlines.map(x => x.title)).toEqual(['Phone screen', 'Interview'])
  })

  // a review email offers the one tap file only when resumefit named both a card and a stage
  it('keeps only usable review guesses', () => {
    const t = empty()
    t.review_items = [
      { id: 'r1', subject: 'Interview with Acme', guess: { status: 'interview', jobId: 'j1', title: 'SWE Intern', company: 'Acme', confidence: 'low' } },
      { id: 'r2', subject: 'About your candidacy', guess: { status: null, jobId: null, title: null, company: 'Varda', confidence: 'low' } },
    ]
    const [first, second] = buildDashboard(t).review
    expect(first.guess).toEqual({ status: 'interview', jobId: 'j1', title: 'SWE Intern', company: 'Acme' })
    expect(second.guess).toBeNull()
  })
})
