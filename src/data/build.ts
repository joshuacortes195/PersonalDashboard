import type { Account, Assignment, BotPerformance, DashboardData, Deadline, Desk, GolfDeal, Holding, Pick, Pipeline, RankRow, Stage } from './types'

// the raw rows the loader pulls from each table, loosely typed since they come straight from the database
export type Row = Record<string, unknown>
export type Tables = {
  job_summary: Row[]
  job_changes: Row[]
  postings: Row[]
  review_items: Row[]
  holdings: Row[]
  account_balances: Row[]
  watchlist: Row[]
  quotes: Row[]
  price_history: Row[]
  news: Row[]
  earnings: Row[]
  rankings: Row[]
  bot_picks: Row[]
  model_versions: Row[]
  bot_equity: Row[]
  bot_orders: Row[]
  calendar_events: Row[]
  assignments: Row[]
  golf_deals: Row[]
  ships: Row[]
  proposals: Row[]
  reports: Row[]
  outreach_drafts: Row[]
  sync_status: Row[]
}

const STAGES: Stage[] = ['saved', 'applied', 'oa', 'interview', 'offer', 'rejected']

// small helpers that read a field as the right type
const str = (v: unknown) => (typeof v === 'string' ? v : null)

// only real web links make it onto a tile, so nothing from outside can sneak in a script or app link
// pass a host pattern to also pin it to one site
export function webUrl(v: unknown, host?: RegExp): string | null {
  if (typeof v !== 'string') return null
  try {
    const url = new URL(v)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (host && !host.test(url.hostname)) return null
    return url.href
  } catch {
    return null
  }
}
const num = (v: unknown) => (v == null || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null)
const sum = (xs: (number | null)[]) => xs.reduce<number>((a, b) => a + (b ?? 0), 0)

// stage counts with zeros for anything resumefit didn't send
function pipeline(rows: Row[]): Pipeline {
  const counts = (rows[0]?.counts ?? {}) as Record<string, unknown>
  return Object.fromEntries(STAGES.map(s => [s, num(counts[s]) ?? 0])) as Pipeline
}

// holdings added up per ticker across accounts, priced with the freshest quote
function holdings(rows: Row[], quotes: Map<string, Row>): Holding[] {
  const bySymbol = new Map<string, Row[]>()
  for (const r of rows) {
    const s = String(r.symbol)
    bySymbol.set(s, [...(bySymbol.get(s) ?? []), r])
  }
  return [...bySymbol.entries()]
    .map(([ticker, list]) => {
      const q = quotes.get(ticker)
      const quantity = sum(list.map(r => num(r.quantity)))
      const price = num(q?.price) ?? num(list[0].price) ?? 0
      return {
        ticker,
        quantity,
        price,
        prevClose: num(q?.prev_close) ?? price,
        marketValue: q ? +(quantity * price).toFixed(2) : sum(list.map(r => num(r.market_value))),
        costBasis: list.some(r => r.cost_basis != null) ? sum(list.map(r => num(r.cost_basis))) : null,
      }
    })
    .sort((a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0))
}

// each brokerage on its own, with its balance and positions, biggest account first
function accounts(rows: Row[], balances: Row[]): Account[] {
  // snaptrade calls it "Vanguard US", the page just says vanguard
  const name = (v: unknown) => (str(v) ?? 'Other').replace(/\s+US$/, '')
  const names = [...new Set([...rows.map(r => name(r.institution)), ...balances.map(b => name(b.institution))])]
  return names
    .map(n => {
      const bal = balances.filter(b => name(b.institution) === n)
      return {
        name: n,
        totalValue: bal.length ? sum(bal.map(b => num(b.total_value))) : null,
        cash: bal.length ? sum(bal.map(b => num(b.cash))) : null,
        positions: rows
          .filter(r => name(r.institution) === n)
          .map(r => ({ ticker: String(r.symbol), quantity: num(r.quantity) ?? 0, costBasis: num(r.cost_basis) })),
      }
    })
    .sort((a, b) => (b.totalValue ?? 0) - (a.totalValue ?? 0))
}

// a list of plain reasons stored as json
const reasons = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : [])

// this week's picks, my own stocks' ranks, and the model behind them
function desk(t: Tables, mine: string[]): Desk {
  const asOf = t.rankings.reduce<string | null>((m, r) => (m == null || String(r.as_of) > m ? String(r.as_of) : m), null)
  const latest = t.rankings.filter(r => String(r.as_of) === asOf)
  const rankRow = (r: Row): RankRow => ({
    ticker: String(r.symbol), rank: num(r.rank) ?? 0, total: num(r.total) ?? latest.length, percentile: num(r.percentile) ?? 0, sector: str(r.sector), reasons: reasons(r.reasons), inUniverse: r.in_universe !== false,
  })
  const bySymbol = new Map(latest.map(r => [String(r.symbol), r]))

  // the newest week the bot rebalanced, held picks first by rank, then what it sold or skipped
  const week = t.bot_picks.reduce<string | null>((m, r) => (m == null || String(r.week) > m ? String(r.week) : m), null)
  const order = { new: 0, kept: 0, skipped_earnings: 1, sold: 2 }
  const picks: Pick[] = t.bot_picks
    .filter(r => String(r.week) === week)
    .map(r => ({ ticker: String(r.symbol), rank: num(r.rank) ?? 0, sector: str(r.sector), status: String(r.status) as Pick['status'], reasons: reasons(r.reasons) }))
    .sort((a, b) => order[a.status] - order[b.status] || a.rank - b.rank)

  // the newest model that went live, the newest nightly refit and the newest weekly check
  const live = t.model_versions.find(m => m.promoted)
  const learned = t.model_versions.find(m => m.mode === 'nightly' && m.promoted)
  const checked = t.model_versions.find(m => (m.mode ?? 'weekly') === 'weekly')
  return {
    asOf,
    week,
    picks,
    myRanks: mine.flatMap(s => (bySymbol.has(s) ? [rankRow(bySymbol.get(s)!)] : [])).sort((a, b) => a.rank - b.rank),
    model: t.model_versions.length
      ? { trainedThrough: str(live?.train_end), learnedAt: str(learned?.created_at), checkedAt: str(checked?.created_at), promoted: checked ? !!checked.promoted : null, reason: str(checked?.reason) }
      : null,
  }
}

// the paper bot's money: this week, since the start, against spy, and its worst drop
function bot(t: Tables): BotPerformance {
  const eq = [...t.bot_equity].sort((a, b) => String(a.day).localeCompare(String(b.day)))
  const first = eq[0]
  const last = eq[eq.length - 1]
  const pct = (a: unknown, b: unknown) => (num(a) && num(b) ? +(((num(b)! / num(a)!) - 1) * 100).toFixed(2) : null)
  const start = num(first?.equity)

  // this week is measured from the last value before this week's monday
  const monday = (d: string) => {
    const x = new Date(`${d}T12:00:00Z`)
    x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7))
    return x.toISOString().slice(0, 10)
  }
  const weekStart = last ? monday(String(last.day)) : null
  const before = [...eq].reverse().find(r => weekStart && String(r.day) < weekStart) ?? first

  // spy scaled to the bot's starting money, so both lines start at the same spot
  const spy0 = num(first?.spy_close)
  const curve = start && spy0 ? eq.map(r => ({ day: String(r.day), bot: num(r.equity) ?? start, spy: +((start * (num(r.spy_close) ?? spy0)) / spy0).toFixed(2) })) : []
  let peak = 0
  let worst = 0
  for (const p of curve) {
    peak = Math.max(peak, p.bot)
    worst = Math.min(worst, p.bot / peak - 1)
  }

  return {
    equity: num(last?.equity),
    botPct: pct(first?.equity, last?.equity),
    spyPct: pct(first?.spy_close, last?.spy_close),
    since: str(first?.day),
    weekPnl: last && before ? +((num(last.equity) ?? 0) - (num(before.equity) ?? 0)).toFixed(2) : null,
    weekPct: last && before ? pct(before.equity, last.equity) : null,
    totalPnl: last && start ? +((num(last.equity) ?? 0) - start).toFixed(2) : null,
    curve,
    maxDrawdownPct: curve.length ? +(worst * 100).toFixed(2) : null,
    recentOrders: t.bot_orders.slice(0, 5).map(o => ({ id: String(o.id), ticker: String(o.symbol), side: String(o.side), status: String(o.status), at: String(o.submitted_at) })),
  }
}

// school work past its due date and not handed in, newest first, only the last three weeks so old terms stay out
export function overdueWork(assignments: Assignment[], now: number): Assignment[] {
  const oldest = now - 21 * 86400_000
  return assignments
    .filter(a => !a.submitted && a.dueAt && new Date(a.dueAt).getTime() < now && new Date(a.dueAt).getTime() > oldest)
    .sort((a, b) => String(b.dueAt).localeCompare(String(a.dueAt)))
}

// the closest deadlines from jobs and from school, soonest first
function deadlines(jobDeadlines: unknown, assignments: Assignment[], now: number): Deadline[] {
  const fromJobs = (Array.isArray(jobDeadlines) ? jobDeadlines : []).map((d: Row): Deadline => ({
    title: d.kind === 'oa' ? 'OA due' : d.kind === 'interview' ? (str(d.type) ?? 'Interview') : 'Due',
    detail: [str(d.company), str(d.title)].filter(Boolean).join(' · '),
    dueAt: String(d.dueAt),
    name: [str(d.company), str(d.title)].filter(Boolean).join(' · '),
    course: null,
    kind: 'job',
    url: webUrl(d.url),
    resume: str(d.resume),
    company: str(d.company),
    role: str(d.title),
    jobKind: str(d.kind),
  }))
  const fromSchool = assignments
    .filter(a => !a.submitted && a.dueAt)
    .map((a): Deadline => ({ title: 'Due', detail: [a.course, a.title].filter(Boolean).join(' · '), dueAt: a.dueAt as string, name: a.title, course: a.course, kind: 'school' }))
  return [...fromJobs, ...fromSchool]
    .filter(d => new Date(d.dueAt).getTime() > now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
}

// resumefit's guess for an email, kept only when it names both a card and a stage, since the one tap button needs both
function usableGuess(raw: unknown): DashboardData['review'][number]['guess'] {
  const g = raw as Row | null
  return g && typeof g.jobId === 'string' && typeof g.status === 'string'
    ? { jobId: g.jobId, status: g.status as Stage, title: str(g.title) ?? undefined, company: str(g.company) ?? undefined }
    : null
}

// turns every table's rows into the one shape the tiles read
export function buildDashboard(t: Tables, now = Date.now()): DashboardData {
  const quotes = new Map(t.quotes.map(q => [String(q.symbol), q]))
  const held = holdings(t.holdings, quotes)
  const heldSet = new Set(held.map(h => h.ticker))

  // up to the last 60 closes per ticker, oldest first
  const history: Record<string, number[]> = {}
  for (const r of [...t.price_history].sort((a, b) => String(a.day).localeCompare(String(b.day)))) {
    const s = String(r.symbol)
    ;(history[s] ??= []).push(Number(r.close))
  }
  for (const s of Object.keys(history)) history[s] = history[s].slice(-60)

  // the next earnings date per ticker
  const today = new Date(now).toISOString().slice(0, 10)
  const earnings: Record<string, string> = {}
  for (const r of [...t.earnings].sort((a, b) => String(a.report_date).localeCompare(String(b.report_date)))) {
    const s = String(r.symbol)
    if (String(r.report_date) >= today && !earnings[s]) earnings[s] = String(r.report_date)
  }

  const assignments: Assignment[] = t.assignments
    .map(r => ({ id: String(r.id), course: str(r.course), title: String(r.title), dueAt: str(r.due_at), url: webUrl(r.url), submitted: !!r.submitted }))
    .sort((a, b) => (a.dueAt ?? '9').localeCompare(b.dueAt ?? '9'))

  const balanceTotal = t.account_balances.length ? sum(t.account_balances.map(b => num(b.total_value))) : null

  return {
    isSample: false,
    pipeline: pipeline(t.job_summary),
    changes: t.job_changes.map(r => ({
      id: String(r.id), title: String(r.title), company: str(r.company), from: str(r.from_status), to: String(r.to_status), source: str(r.source), at: String(r.changed_at),
    })),
    postings: t.postings.map(r => ({
      id: String(r.id), role: String(r.title), company: String(r.company), location: str(r.location) ?? '', url: webUrl(r.url) ?? '#', match: num(r.fit), resume: str(r.best_resume), postedAt: String(r.posted_at ?? r.first_seen), source: str(r.source),
    })),
    review: t.review_items.map(r => ({
      id: String(r.id), from: str(r.sender), subject: String(r.subject), snippet: str(r.snippet), receivedAt: str(r.received_at),
      guess: usableGuess(r.guess),
    })),
    holdings: held.map(h => (earnings[h.ticker] ? { ...h, note: 'earnings soon' } : h)),
    accounts: accounts(t.holdings, t.account_balances),
    watchlist: t.watchlist
      .map(r => String(r.symbol))
      .filter(s => !heldSet.has(s))
      .map(s => ({ ticker: s, price: num(quotes.get(s)?.price), prevClose: num(quotes.get(s)?.prev_close) })),
    totalValue: balanceTotal ?? (held.length ? sum(held.map(h => h.marketValue)) : null),
    cash: t.account_balances.length ? sum(t.account_balances.map(b => num(b.cash))) : null,
    history,
    news: t.news.map(r => ({
      id: String(r.id), ticker: String(r.symbol), headline: String(r.headline), url: webUrl(r.url), source: str(r.source), sentiment: num(r.sentiment), publishedAt: String(r.published_at),
    })),
    earnings,
    desk: desk(t, [...new Set([...held.map(h => h.ticker), ...t.watchlist.map(r => String(r.symbol))])]),
    bot: bot(t),
    calendar: t.calendar_events.map(r => ({
      id: String(r.id), start: String(r.starts_at), end: str(r.ends_at), allDay: !!r.all_day, title: String(r.title), calendar: str(r.calendar),
    })),
    assignments,
    deadlines: deadlines(t.job_summary[0]?.deadlines, assignments, now),
    golf: tagGolf(t.golf_deals.map(r => ({
      id: String(r.id), course: str(r.course), teeTime: str(r.tee_time), price: num(r.price), originalPrice: num(r.original_price), url: webUrl(r.url, /(^|\.)(golfnow|teeoff)\.com$/), subject: String(r.subject), receivedAt: String(r.received_at),
    }))),
    ships: t.ships.map(r => ({
      id: String(r.id), project: String(r.project), title: String(r.title), summary: str(r.summary), status: r.status === 'waiting' ? 'waiting' as const : 'shipped' as const, link: webUrl(r.link, /^github\.com$/), at: String(r.updated_at),
      approvedAt: str(r.approved_at), canGo: r.status === 'waiting' && typeof r.sha === 'string' && r.sha.length === 40,
    })),
    proposals: t.proposals.map(r => ({
      id: String(r.id), project: String(r.project), title: String(r.title), pitch: String(r.pitch), why: str(r.why),
      size: r.size === 'small' || r.size === 'medium' || r.size === 'large' ? r.size : null,
      status: r.status === 'approved' || r.status === 'skipped' ? r.status : 'new' as const,
      at: String(r.created_at),
    })),
    reports: t.reports.map(r => ({
      id: String(r.id), project: String(r.project), title: String(r.title), summary: str(r.summary), body: String(r.body ?? ''),
      weekOf: String(r.week_of).slice(0, 10), at: String(r.updated_at ?? r.created_at),
    })),
    // drafts with a link that isn't a linkedin or web link are dropped, the rest keep their order
    outreach: t.outreach_drafts.flatMap((r): DashboardData['outreach'] => {
      const profileUrl = webUrl(r.profile_url, /^(www\.)?linkedin\.com$/)
      const groupKind = r.group_kind === 'applied' || r.group_kind === 'cbu' || r.group_kind === 'socal' || r.group_kind === 'bigtech' ? r.group_kind : null
      if (!profileUrl || !groupKind) return []
      return [{
        id: String(r.id), name: String(r.name), title: str(r.title), company: str(r.company), location: str(r.location), profileUrl, groupKind,
        why: str(r.why), sources: Array.isArray(r.sources) ? r.sources.map(s => webUrl(s)).filter((s): s is string => s !== null) : [],
        note: String(r.note ?? ''), followup: str(r.followup),
        status: r.status === 'approved' || r.status === 'skipped' || r.status === 'sent' ? r.status : 'new',
        at: String(r.created_at), decidedAt: str(r.decided_at),
      }]
    }),
    sync: t.sync_status.map(r => ({ source: String(r.source), ok: !!r.ok, message: str(r.message), ranAt: String(r.ran_at) })),
  }
}

// tags deals priced well under what the same course usually costs (needs a few past deals to judge)
export function tagGolf(deals: GolfDeal[]): GolfDeal[] {
  const byCourse = new Map<string, number[]>()
  for (const d of deals) {
    if (d.course && d.price != null) byCourse.set(d.course, [...(byCourse.get(d.course) ?? []), d.price])
  }
  return deals.map(d => {
    const prices = d.course ? byCourse.get(d.course) : undefined
    if (!prices || prices.length < 3 || d.price == null) return d
    const sorted = [...prices].sort((a, b) => a - b)
    const mid = sorted.length >> 1
    const usual = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
    return d.price <= usual * 0.85 ? { ...d, belowUsual: true } : d
  })
}
