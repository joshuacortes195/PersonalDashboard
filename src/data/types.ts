// the stages a job can be in, same as resumefit
export type Stage = 'saved' | 'applied' | 'oa' | 'interview' | 'offer' | 'rejected'

// how many tracker cards sit in each stage
export type Pipeline = Record<Stage, number>

// a tracker card that moved stage
export type JobChange = {
  id: string
  title: string
  company: string | null
  from: string | null
  to: string
  source: string | null
  at: string
}

// a new internship posting from resumefit's feed
export type Posting = {
  id: string
  role: string
  company: string
  location: string
  url: string
  match: number | null
  resume: string | null
  postedAt: string
  // where resumefit found it, tracker postings come with a title only
  source: string | null
}

// a job email resumefit couldn't place, with its best guess when it has one
export type ReviewItem = {
  id: string
  from: string | null
  subject: string
  snippet: string | null
  receivedAt: string | null
  guess: { status: Stage; jobId: string; title?: string; company?: string } | null
}

// one stock i own, added up across my accounts
export type Holding = {
  ticker: string
  quantity: number
  price: number
  prevClose: number
  marketValue: number | null
  costBasis: number | null
  note?: string
}

// one brokerage account and what's in it, so robinhood and vanguard show up apart
export type Account = {
  name: string
  totalValue: number | null
  cash: number | null
  positions: { ticker: string; quantity: number; costBasis: number | null }[]
}

// a ticker i'm watching but don't own
export type Watch = {
  ticker: string
  price: number | null
  prevClose: number | null
}

// a headline about one of my tickers
export type Headline = {
  id: string
  ticker: string
  headline: string
  url: string | null
  source: string | null
  sentiment: number | null
  publishedAt: string
}

// where one stock ranks against the whole s&p 500 for the coming week
export type RankRow = {
  ticker: string
  rank: number
  total: number
  percentile: number
  sector: string | null
  reasons: string[]
  // false for anything outside the s&p 500, like a fund, ranked for reference only
  inUniverse: boolean
}

// one of the bot's picks for the week
export type Pick = {
  ticker: string
  rank: number
  sector: string | null
  status: 'kept' | 'new' | 'sold' | 'skipped_earnings'
  reasons: string[]
}

// the ranker's view of this week: the bot's picks, my own stocks' ranks and the model behind it
export type Desk = {
  asOf: string | null
  week: string | null
  picks: Pick[]
  myRanks: RankRow[]
  // learnedAt is the newest nightly refit, checkedAt the newest weekly promotion check
  model: { trainedThrough: string | null; learnedAt: string | null; checkedAt: string | null; promoted: boolean | null; reason: string | null } | null
}

// the paper bot's value against the same money in spy
export type BotPerformance = {
  equity: number | null
  botPct: number | null
  spyPct: number | null
  since: string | null
  // this week's gain or loss, against last week's final value
  weekPnl: number | null
  weekPct: number | null
  totalPnl: number | null
  // the bot's account and what the same starting money in spy would be worth, day by day
  curve: { day: string; bot: number; spy: number }[]
  maxDrawdownPct: number | null
  recentOrders: { id: string; ticker: string; side: string; status: string; at: string }[]
}

// something on today's calendar
export type CalendarItem = {
  id: string
  start: string
  end: string | null
  allDay: boolean
  title: string
  calendar: string | null
}

// a canvas assignment or quiz
export type Assignment = {
  id: string
  course: string | null
  title: string
  dueAt: string | null
  url: string | null
  submitted: boolean
}

// something due, from school or the job hunt
export type Deadline = {
  // the kind of thing, like "Due", "OA due" or "Phone screen"
  title: string
  detail: string
  dueAt: string
  // what it is on its own, and the course it's for when it's school work
  name: string
  course: string | null
  kind: 'school' | 'job'
  // for job deadlines: the posting link and resume version when resumefit sends them
  url?: string | null
  resume?: string | null
  // the company and role on their own, used by the interview card
  company?: string | null
  role?: string | null
  // what kind of job deadline it is, like oa or interview
  jobKind?: string | null
}

// a golfnow hot deal from email
export type GolfDeal = {
  id: string
  course: string | null
  teeTime: string | null
  price: number | null
  originalPrice: number | null
  // true when the price is well under what this course usually costs
  belowUsual?: boolean
  url: string | null
  subject: string
  receivedAt: string
}

// one change the team made: live already, or waiting for me to say go
export type Ship = {
  id: string
  project: string
  title: string
  summary: string | null
  status: 'shipped' | 'waiting'
  link: string | null
  at: string
  // when i tapped go, and whether this one can take a go at all (it needs a tested commit)
  approvedAt?: string | null
  canGo?: boolean
}

// an idea the team pitched to me, waiting for me to approve or skip it
export type Proposal = {
  id: string
  project: string
  title: string
  pitch: string
  why: string | null
  size: 'small' | 'medium' | 'large' | null
  status: 'new' | 'approved' | 'skipped'
  at: string
}

// a weekly research report, the body is plain markdown
export type Report = {
  id: string
  project: string
  title: string
  summary: string | null
  body: string
  weekOf: string
  at: string
}

// a linkedin draft the team wrote for me, i copy the note and send it myself
export type OutreachDraft = {
  id: string
  name: string
  title: string | null
  company: string | null
  location: string | null
  profileUrl: string
  // which of the four groups the person is in, shown as a chip
  groupKind: 'applied' | 'cbu' | 'socal' | 'bigtech'
  why: string | null
  sources: string[]
  note: string
  followup: string | null
  status: 'new' | 'approved' | 'skipped' | 'sent'
  at: string
  decidedAt: string | null
}

// how each background sync last went
export type SyncState = {
  source: string
  ok: boolean
  message: string | null
  ranAt: string
}

// everything the dashboard needs in one shape
export type DashboardData = {
  isSample: boolean
  pipeline: Pipeline
  changes: JobChange[]
  postings: Posting[]
  review: ReviewItem[]
  holdings: Holding[]
  accounts: Account[]
  watchlist: Watch[]
  totalValue: number | null
  cash: number | null
  history: Record<string, number[]>
  news: Headline[]
  earnings: Record<string, string>
  desk: Desk
  bot: BotPerformance
  calendar: CalendarItem[]
  assignments: Assignment[]
  deadlines: Deadline[]
  golf: GolfDeal[]
  ships: Ship[]
  proposals: Proposal[]
  reports: Report[]
  outreach: OutreachDraft[]
  sync: SyncState[]
}
