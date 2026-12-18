import type { DashboardData } from './types'

// a time some hours from now, so sample deadlines and events always look fresh
const fromNow = (hours: number) => new Date(Date.now() + hours * 3600_000).toISOString()

// today at a local clock time, for the sample calendar
const todayAt = (h: number, m = 0) => {
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

// a made up price line for the little charts
const line = (start: number, drift: number) => Array.from({ length: 30 }, (_, i) => +(start * (1 + drift * i + Math.sin(i / 2) * 0.01)).toFixed(2))

// fake data so the ui works before anything is hooked up
export const mock: DashboardData = {
  isSample: true,
  pipeline: { saved: 6, applied: 18, oa: 3, interview: 1, offer: 0, rejected: 4 },
  changes: [
    { id: 'c1', title: 'SWE Intern', company: '[Company]', from: 'applied', to: 'oa', source: 'email', at: fromNow(-2) },
    { id: 'c2', title: 'Robotics Intern', company: '[Company]', from: 'oa', to: 'interview', source: 'email', at: fromNow(-30) },
  ],
  postings: [
    { id: 'p1', role: 'Software Engineering Intern', company: '[Company]', location: 'Irvine, CA', url: '#', match: 86, resume: 'SWE', postedAt: fromNow(-3), source: 'greenhouse' },
    { id: 'p2', role: 'Robotics Software Intern', company: '[Company]', location: 'San Diego, CA', url: '#', match: 82, resume: 'CV-Robotics', postedAt: fromNow(-5), source: 'greenhouse' },
    { id: 'p3', role: 'Machine Learning Intern', company: '[Company]', location: 'Remote', url: '#', match: 74, resume: 'ML-AI', postedAt: fromNow(-20), source: 'greenhouse' },
    { id: 'p4', role: 'Backend Engineer Intern', company: '[Company]', location: 'Austin, TX', url: '#', match: 69, resume: 'Backend', postedAt: fromNow(-22), source: 'greenhouse' },
    { id: 'p5', role: 'Computer Vision Intern', company: '[Company]', location: 'Pittsburgh, PA', url: '#', match: 65, resume: 'CV-Robotics', postedAt: fromNow(-30), source: 'greenhouse' },
  ],
  review: [
    { id: 'r1', from: 'careers@company.com', subject: 'Update on your application', snippet: 'Thank you for your interest. We wanted to reach out about next steps…', receivedAt: fromNow(-5), guess: { status: 'rejected', jobId: 'j1', title: 'SWE Intern', company: '[Company]' } },
    { id: 'r2', from: 'no-reply@ats.example.com', subject: 'Your application status', snippet: 'We received your application and will be in touch.', receivedAt: fromNow(-9), guess: null },
  ],
  holdings: [
    { ticker: 'NVDA', quantity: 4, price: 182.4, prevClose: 178.65, marketValue: 729.6, costBasis: 480, note: 'earnings soon' },
    { ticker: 'AMD', quantity: 3, price: 151.2, prevClose: 150.0, marketValue: 453.6, costBasis: 390 },
    { ticker: 'AMZN', quantity: 2, price: 221.7, prevClose: 222.59, marketValue: 443.4, costBasis: 400 },
    { ticker: 'QCOM', quantity: 2, price: 168.9, prevClose: 168.39, marketValue: 337.8, costBasis: 310 },
    { ticker: 'TSLA', quantity: 1, price: 341.5, prevClose: 347.06, marketValue: 341.5, costBasis: 260 },
    { ticker: 'AAPL', quantity: 2, price: 236.1, prevClose: 234.92, marketValue: 472.2, costBasis: 420 },
  ],
  accounts: [
    { name: 'Robinhood', totalValue: 2340.5, cash: 40, positions: [
      { ticker: 'NVDA', quantity: 4, costBasis: 480 }, { ticker: 'AMD', quantity: 3, costBasis: 390 },
      { ticker: 'QCOM', quantity: 2, costBasis: 310 }, { ticker: 'TSLA', quantity: 1, costBasis: 260 },
      { ticker: 'AAPL', quantity: 2, costBasis: 420 },
    ] },
    { name: 'Vanguard', totalValue: 487.6, cash: 10, positions: [{ ticker: 'AMZN', quantity: 2, costBasis: 400 }] },
  ],
  watchlist: [
    { ticker: 'PLTR', price: 74.3, prevClose: 73.1 },
    { ticker: 'MSFT', price: 455.2, prevClose: 457.0 },
  ],
  totalValue: 2828.1,
  cash: 50,
  history: { NVDA: line(160, 0.004), AMD: line(140, 0.003), AMZN: line(215, 0.001), QCOM: line(160, 0.002), TSLA: line(360, -0.002), AAPL: line(228, 0.001) },
  news: [
    { id: 'n1', ticker: 'NVDA', headline: '[Headline about data center demand]', url: '#', source: 'Sample', sentiment: 0.5, publishedAt: fromNow(-3) },
    { id: 'n2', ticker: 'TSLA', headline: '[Headline about deliveries]', url: '#', source: 'Sample', sentiment: -0.5, publishedAt: fromNow(-6) },
    { id: 'n3', ticker: 'AMD', headline: '[Headline about a new chip]', url: '#', source: 'Sample', sentiment: 0.5, publishedAt: fromNow(-8) },
  ],
  earnings: { NVDA: fromNow(24 * 9).slice(0, 10) },
  desk: {
    asOf: fromNow(-12).slice(0, 10),
    week: fromNow(-12).slice(0, 10),
    picks: [
      { ticker: 'AMD', rank: 1, sector: 'Information Technology', status: 'new', reasons: ['12-month momentum (high vs peers)', 'Information Technology sector'] },
      { ticker: 'JPM', rank: 3, sector: 'Financials', status: 'kept', reasons: ['3-month return vs its sector (high vs peers)'] },
      { ticker: 'XOM', rank: 5, sector: 'Energy', status: 'new', reasons: ['last week\'s return (low vs peers)'] },
      { ticker: 'KO', rank: 61, sector: 'Consumer Staples', status: 'sold', reasons: [] },
    ],
    myRanks: [
      { ticker: 'NVDA', rank: 34, total: 503, percentile: 0.934, sector: 'Information Technology', reasons: [], inUniverse: true },
      { ticker: 'TSLA', rank: 402, total: 503, percentile: 0.2, sector: 'Consumer Discretionary', reasons: [], inUniverse: true },
    ],
    model: { trainedThrough: fromNow(-24).slice(0, 10), learnedAt: fromNow(-14), checkedAt: fromNow(-24 * 2), promoted: true, reason: 'sample' },
  },
  bot: {
    equity: 101_240,
    botPct: 1.24,
    spyPct: 0.9,
    since: fromNow(-24 * 30).slice(0, 10),
    weekPnl: 412,
    weekPct: 0.41,
    totalPnl: 1240,
    curve: [100_000, 100_300, 99_800, 100_600, 100_828, 101_240].map((v, i) => ({ day: fromNow(-24 * (30 - i * 6)).slice(0, 10), bot: v, spy: 100_000 + i * 180 })),
    maxDrawdownPct: -0.5,
    recentOrders: [{ id: 'o1', ticker: 'AMD', side: 'buy', status: 'filled', at: fromNow(-48) }],
  },
  calendar: [
    { id: 'e1', start: todayAt(9), end: todayAt(10, 15), allDay: false, title: 'Class', calendar: 'School' },
    { id: 'e2', start: todayAt(13), end: todayAt(17), allDay: false, title: 'Ormco shift', calendar: 'Work' },
    { id: 'e3', start: todayAt(18, 30), end: todayAt(19, 30), allDay: false, title: 'Muay Thai', calendar: 'Gym' },
  ],
  assignments: [
    { id: 'a1', course: 'EGR 325', title: 'Database project sprint', dueAt: todayAt(23, 59), url: '#', submitted: false },
    { id: 'a2', course: 'ENGR 3060', title: 'Internship log', dueAt: fromNow(60), url: '#', submitted: false },
    { id: 'a3', course: 'CSC 322', title: 'HikeCrew final demo', dueAt: fromNow(24 * 6), url: '#', submitted: false },
  ],
  deadlines: [
    { title: 'OA due', detail: '[Company] · SWE Intern', dueAt: fromNow(4 * 24 + 21.2), name: '[Company] · SWE Intern', course: null, kind: 'job', company: '[Company]', role: 'SWE Intern', jobKind: 'oa' },
    { title: 'Phone screen', detail: '[Company] · Robotics Intern', dueAt: fromNow(2 * 24 + 5), name: '[Company] · Robotics Intern', course: null, kind: 'job', url: '#', resume: 'Software resume', company: '[Company]', role: 'Robotics Intern', jobKind: 'interview' },
  ],
  golf: [
    { id: 'g1', course: '[Course]', teeTime: 'Sat 7:40 AM', price: 34, originalPrice: 59, belowUsual: true, url: '#', subject: 'Hot Deal near you', receivedAt: fromNow(-4) },
  ],
  ships: [
    { id: 's1', project: 'Dashboard', title: 'Due dates now show how many days are left', summary: 'The next due tile counts down in days once something is under a week away.', status: 'shipped', link: '#', at: fromNow(-3) },
    { id: 's2', project: 'Stock predictor', title: 'Sector momentum feature', summary: 'Adds how each stock\'s sector did over the last 3 months. Better on 2018 to 2023, holding up on the holdout.', status: 'waiting', link: '#', at: fromNow(-9) },
    { id: 's3', project: 'Dashboard', title: 'Smoother holdings table on the phone', summary: null, status: 'shipped', link: '#', at: fromNow(-26) },
  ],
  proposals: [
    { id: 'p1', project: 'Dashboard', title: 'A weekly recap card every Sunday', pitch: 'A card that sums up the week: applications sent, what the bot made, what got done for school.', why: 'One look on Sunday night instead of opening every page.', size: 'medium', status: 'new', at: fromNow(-2) },
    { id: 'p2', project: 'Stock predictor', title: 'Try sector momentum in the ranker', pitch: 'Add how each stock\'s sector did over the last 3 months as a feature and test it on 2018 to 2023.', why: null, size: 'small', status: 'new', at: fromNow(-5) },
  ],
  reports: [
    {
      id: 'r1', project: 'Stock predictor', title: 'Week of [date]: what traders tried this week', weekOf: fromNow(-20).slice(0, 10), at: fromNow(-20),
      summary: 'Sample report. The real one lands every Sunday morning with sources for every number.',
      body: [
        '## The short version',
        'Sample text. Most results people post are backtests, and only a few show a live record.',
        '',
        '## What people are doing',
        '- **[Strategy]**: a weekly momentum ranker on large caps. Claimed **+[x]%** over [time]. Evidence: live broker screenshots ([source](#))',
        '- **[Strategy]**: an options bot sold as a subscription. Claimed returns, no record shown. Evidence: self reported',
        '',
        '| Who | What | Claimed | Evidence |',
        '| --- | --- | --- | --- |',
        '| [Person] | Momentum ranker | +[x]%/yr | Live record |',
        '| [Person] | Options bot | +[x]%/mo | Self reported |',
        '',
        '## How mine compares',
        'Sample text comparing the ranker to what people shared.',
      ].join('\n'),
    },
  ],
  outreach: [
    { id: `${new Date().toISOString().slice(0, 10)}:sample-one`, name: 'Jordan Lee', title: 'Software Engineer', company: '[Company]', location: 'Irvine, CA', profileUrl: 'https://www.linkedin.com/in/sample-one', groupKind: 'applied', why: 'applied to the swe intern role last week', sources: [], note: 'Hi Jordan! I’m Alex, a Computer Science student at State University. I just applied for the SWE intern role at [Company] and would love to hear what your work there is like. Open to a quick call this week?', followup: 'Thanks for connecting, Jordan! Like I mentioned, I’d love to hop on a quick 15 minute call whenever works for you this week.', status: 'new', at: fromNow(-2), decidedAt: null },
    { id: `${new Date().toISOString().slice(0, 10)}:sample-two`, name: 'Priya Shah', title: 'Machine Learning Engineer', company: '[Company]', location: 'San Diego, CA', profileUrl: 'https://www.linkedin.com/in/sample-two', groupKind: 'cbu', why: 'went from State University to an ML role at [Company]', sources: [], note: 'Hi Priya! I’m Alex, a Computer Science student at State University. I saw you went from State University to your ML role at [Company], and I’d love to hear how you got there. Would you be open to a quick call this week?', followup: null, status: 'approved', at: fromNow(-5), decidedAt: fromNow(-1) },
    { id: `${new Date().toISOString().slice(0, 10)}:sample-three`, name: 'Sam Rivera', title: 'Backend Engineer', company: '[Company]', location: 'Remote', profileUrl: 'https://www.linkedin.com/in/sample-three', groupKind: 'bigtech', why: 'works on the payments API at [Company]', sources: [], note: 'Hi Sam! I’m Alex, a Computer Science student at State University getting into software engineering. I saw your work on the payments API at [Company] and would love to hear about it. Open to a quick call sometime this week?', followup: 'Thanks for connecting, Sam! Like I mentioned, I’d love to hop on a quick 15 minute call whenever works for you this week.', status: 'sent', at: fromNow(-30), decidedAt: fromNow(-4) },
  ],
  sync: [],
}
