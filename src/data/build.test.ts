import { describe, expect, it } from 'vitest'
import { buildDashboard, overdueWork, tagGolf, webUrl, type Tables } from './build'

// a database with nothing in it
const empty = (): Tables => ({
  job_summary: [], job_changes: [], postings: [], review_items: [], holdings: [], account_balances: [], watchlist: [], quotes: [],
  price_history: [], news: [], earnings: [], rankings: [], bot_picks: [], model_versions: [], bot_equity: [], bot_orders: [], calendar_events: [], assignments: [],
  golf_deals: [], ships: [], proposals: [], reports: [], sync_status: [],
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

  // robinhood and vanguard come out as their own accounts with their own balances, biggest first
  it('splits accounts by brokerage', () => {
    const t = empty()
    t.holdings = [
      { symbol: 'NVDA', quantity: 2, institution: 'Robinhood', cost_basis: 200 },
      { symbol: 'VTI', quantity: 5, institution: 'Vanguard US', cost_basis: 1000 },
      { symbol: 'NVDA', quantity: 1, institution: 'Vanguard US' },
    ]
    t.account_balances = [
      { account: 'r', institution: 'Robinhood', total_value: 400, cash: 20 },
      { account: 'v', institution: 'Vanguard US', total_value: 1600, cash: 0 },
    ]
    const [v, r] = buildDashboard(t).accounts
    expect(v).toMatchObject({ name: 'Vanguard', totalValue: 1600, cash: 0 })
    expect(v.positions).toEqual([{ ticker: 'VTI', quantity: 5, costBasis: 1000 }, { ticker: 'NVDA', quantity: 1, costBasis: null }])
    expect(r).toMatchObject({ name: 'Robinhood', totalValue: 400, cash: 20, positions: [{ ticker: 'NVDA', quantity: 2, costBasis: 200 }] })
  })

  // watchlist leaves out anything i already own
  it('keeps the watchlist to stocks i do not own', () => {
    const t = empty()
    t.holdings = [{ symbol: 'AMD', quantity: 1, price: 150 }]
    t.watchlist = [{ symbol: 'AMD' }, { symbol: 'PLTR' }]
    expect(buildDashboard(t).watchlist.map(w => w.ticker)).toEqual(['PLTR'])
  })

  // the desk reads the newest night's ranks for my stocks and the newest week's picks
  it('builds the desk from the newest ranking and picks', () => {
    const t = empty()
    t.holdings = [{ id: 'a|NVDA', account: 'a', symbol: 'NVDA', quantity: 1, price: 100 }]
    t.watchlist = [{ symbol: 'AMD' }, { symbol: 'ZZZ' }]
    t.rankings = [
      { as_of: '2026-12-03', symbol: 'NVDA', rank: 99, total: 500, percentile: 0.8, sector: 'Information Technology', reasons: [] },
      { as_of: '2026-12-04', symbol: 'NVDA', rank: 40, total: 500, percentile: 0.92, sector: 'Information Technology', reasons: ['x'] },
      { as_of: '2026-12-04', symbol: 'AMD', rank: 7, total: 500, percentile: 0.988, sector: 'Information Technology', reasons: [] },
    ]
    t.bot_picks = [
      { week: '2026-11-27', symbol: 'OLD', rank: 1, status: 'new', reasons: [] },
      { week: '2026-12-04', symbol: 'KO', rank: 80, status: 'sold', reasons: [] },
      { week: '2026-12-04', symbol: 'JPM', rank: 9, status: 'kept', reasons: [] },
      { week: '2026-12-04', symbol: 'AMD', rank: 7, status: 'new', reasons: ['momentum'] },
    ]
    t.model_versions = [
      { id: 'c', created_at: '2026-12-08T02:30:00Z', mode: 'nightly', promoted: true, train_end: '2026-12-07', reason: 'nightly refit' },
      { id: 'b', created_at: '2026-12-05T12:00:00Z', mode: 'weekly', promoted: false, train_end: '2026-11-27', reason: 'kept' },
      { id: 'a', created_at: '2026-11-28T12:00:00Z', promoted: true, train_end: '2026-11-20', reason: 'first' },
    ]
    const d = buildDashboard(t).desk
    expect(d.asOf).toBe('2026-12-04')
    expect(d.myRanks.map(r => [r.ticker, r.rank])).toEqual([['AMD', 7], ['NVDA', 40]])
    expect(d.picks.map(p => p.ticker)).toEqual(['AMD', 'JPM', 'KO'])
    // the nightly refit is what's live, the weekly check kept the old recipe
    expect(d.model).toMatchObject({ trainedThrough: '2026-12-07', learnedAt: '2026-12-08T02:30:00Z', checkedAt: '2026-12-05T12:00:00Z', promoted: false })
  })

  // the paper bot is compared to spy from its first day
  it('compares the bot to spy', () => {
    const t = empty()
    t.bot_equity = [{ day: '2026-12-03', equity: 102_000, spy_close: 606 }, { day: '2026-12-01', equity: 100_000, spy_close: 600 }]
    expect(buildDashboard(t).bot).toMatchObject({ botPct: 2, spyPct: 1, since: '2026-12-01', equity: 102_000, totalPnl: 2000 })
  })

  // this week's money is measured from last week's final value, and spy is scaled to the same start
  it('works out the week and the chart', () => {
    const t = empty()
    t.bot_equity = [
      { day: '2026-11-25', equity: 100_000, spy_close: 600 },
      { day: '2026-11-27', equity: 99_000, spy_close: 606 },
      { day: '2026-12-01', equity: 99_500, spy_close: 600 },
      { day: '2026-12-04', equity: 101_000, spy_close: 612 },
    ]
    const b = buildDashboard(t).bot
    expect(b.weekPnl).toBe(2000)
    expect(b.weekPct).toBeCloseTo(2.02, 2)
    expect(b.curve[3]).toEqual({ day: '2026-12-04', bot: 101_000, spy: 102_000 })
    expect(b.maxDrawdownPct).toBe(-1)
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

  // interview deadlines keep the company, role, link and resume for the prep card
  it('keeps interview prep details', () => {
    const t = empty()
    const now = Date.parse('2026-12-04T12:00:00Z')
    t.job_summary = [{ counts: {}, deadlines: [
      { kind: 'interview', title: 'ML Intern', company: 'Globex', dueAt: '2026-12-06T17:00:00Z', url: 'https://x.test/j', resume: 'ML resume' },
    ] }]
    expect(buildDashboard(t, now).deadlines[0]).toMatchObject({ jobKind: 'interview', company: 'Globex', role: 'ML Intern', url: 'https://x.test/j', resume: 'ML resume' })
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

  // a pitch comes through with its size and status, and unknown values fall back safely
  it('maps the team pitches', () => {
    const t = empty()
    t.proposals = [
      { id: 'dash:recap', project: 'Dashboard', title: 'Recap', pitch: 'p', why: null, size: 'huge', status: 'new', created_at: '2026-12-05T20:00:00Z' },
      { id: 'dash:x', project: 'Dashboard', title: 'X', pitch: 'p', why: 'w', size: 'small', status: 'approved', created_at: '2026-12-05T19:00:00Z' },
    ]
    const [a, b] = buildDashboard(t).proposals
    expect(a).toMatchObject({ id: 'dash:recap', size: null, status: 'new', at: '2026-12-05T20:00:00Z' })
    expect(b).toMatchObject({ size: 'small', status: 'approved', why: 'w' })
  })

  // a weekly report keeps its markdown and trims the date to the day
  it('maps the weekly reports', () => {
    const t = empty()
    t.reports = [{ id: 'stock-predictor:2026-12-06', project: 'Stock predictor', title: 'Week of Dec 6', summary: null, body: '# Hi', week_of: '2026-12-06T00:00:00Z', updated_at: '2026-12-06T16:00:00Z' }]
    expect(buildDashboard(t).reports[0]).toEqual({
      id: 'stock-predictor:2026-12-06', project: 'Stock predictor', title: 'Week of Dec 6', summary: null, body: '# Hi', weekOf: '2026-12-06', at: '2026-12-06T16:00:00Z',
    })
  })

  // a team log row comes through with its status, and anything odd counts as shipped
  it('maps the ships log', () => {
    const t = empty()
    t.ships = [
      { id: 'dash:improve/a', project: 'Dashboard', title: 'A', summary: null, status: 'waiting', link: 'https://github.com/x', updated_at: '2026-12-05T20:00:00Z' },
      { id: 'dash:improve/b', project: 'Dashboard', title: 'B', summary: 'b', status: 'weird', link: null, updated_at: '2026-12-05T19:00:00Z' },
    ]
    const [a, b] = buildDashboard(t).ships
    expect(a).toEqual({ id: 'dash:improve/a', project: 'Dashboard', title: 'A', summary: null, status: 'waiting', link: 'https://github.com/x', at: '2026-12-05T20:00:00Z', approvedAt: null, canGo: false })
    expect(b.status).toBe('shipped')
  })

  // the go button only shows for a waiting change with a tested commit
  it('lets a waiting ship with a commit take a go', () => {
    const t = empty()
    t.ships = [
      { id: 'dash:improve/a', project: 'Dashboard', title: 'A', status: 'waiting', sha: 'a'.repeat(40), approved_at: '2026-12-06T10:00:00Z', updated_at: '2026-12-06T09:00:00Z' },
      { id: 'dash:improve/b', project: 'Dashboard', title: 'B', status: 'shipped', sha: 'b'.repeat(40), updated_at: '2026-12-06T09:00:00Z' },
    ]
    const [a, b] = buildDashboard(t).ships
    expect(a.canGo).toBe(true)
    expect(a.approvedAt).toBe('2026-12-06T10:00:00Z')
    expect(b.canGo).toBe(false)
  })
})

// outside links only reach a tile when they're plain web links
describe('webUrl', () => {
  it('keeps web links and drops scripts, data and app links', () => {
    expect(webUrl('https://example.com/a')).toBe('https://example.com/a')
    expect(webUrl('javascript:alert(1)')).toBeNull()
    expect(webUrl(' JaVaScRiPt:alert(1)')).toBeNull()
    expect(webUrl('data:text/html,<script>1</script>')).toBeNull()
    expect(webUrl('vbscript:x')).toBeNull()
    expect(webUrl('not a url')).toBeNull()
    expect(webUrl(42)).toBeNull()
  })

  it('pins a link to one site when asked', () => {
    expect(webUrl('https://github.com/x/y', /^github\.com$/)).toBe('https://github.com/x/y')
    expect(webUrl('https://github.com.evil.example/x', /^github\.com$/)).toBeNull()
    expect(webUrl('https://evil.example/login', /^github\.com$/)).toBeNull()
  })
})

describe('tagGolf', () => {
  const deal = (id: string, course: string | null, price: number | null) => ({
    id, course, teeTime: null, price, originalPrice: null, url: null, subject: 's', receivedAt: '2026-01-01',
  })
  it('tags a deal well under the usual price for that course', () => {
    const out = tagGolf([deal('a', 'Pines', 30), deal('b', 'Pines', 50), deal('c', 'Pines', 52), deal('d', 'Pines', 48)])
    expect(out.map(d => !!d.belowUsual)).toEqual([true, false, false, false])
  })
  it('does not guess with fewer than three deals or no price', () => {
    const out = tagGolf([deal('a', 'Pines', 10), deal('b', 'Pines', 50), deal('c', null, 5), deal('d', 'Oaks', null)])
    expect(out.every(d => !d.belowUsual)).toBe(true)
  })
})

describe('overdueWork', () => {
  const now = Date.parse('2026-12-07T12:00:00Z')
  const a = (id: string, dueAt: string | null, submitted = false) => ({ id, course: null, title: id, dueAt, url: null, submitted })
  it('lists late work that is not handed in, newest first', () => {
    const list = overdueWork([a('old', '2026-12-01T00:00:00Z'), a('new', '2026-12-06T00:00:00Z'), a('done', '2026-12-05T00:00:00Z', true), a('future', '2026-12-09T00:00:00Z'), a('none', null)], now)
    expect(list.map(x => x.id)).toEqual(['new', 'old'])
  })
  it('drops anything older than three weeks', () => {
    expect(overdueWork([a('ancient', '2026-10-01T00:00:00Z')], now)).toEqual([])
  })
})

// headlines carry their summary through, and a missing one stays empty
describe('headline summary', () => {
  it('keeps the summary when there is one', () => {
    const t = empty()
    t.news = [
      { id: 'a', symbol: 'NVDA', headline: 'One', url: null, source: 'Wire', summary: 'A short story.', sentiment: 0.5, published_at: '2026-12-08T10:00:00Z' },
      { id: 'b', symbol: 'AMD', headline: 'Two', url: null, source: null, sentiment: null, published_at: '2026-12-08T09:00:00Z' },
    ]
    const [a, b] = buildDashboard(t).news
    expect(a.summary).toBe('A short story.')
    expect(b.summary).toBeNull()
  })
})
