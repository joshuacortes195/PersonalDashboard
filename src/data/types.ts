// one stage of the job hunt
export type Stage = 'applied' | 'oa' | 'interview' | 'offer' | 'closed'

// how many applications sit in each stage
export type Pipeline = Record<Stage, number>

// an email about an application, sorted into a stage
export type MailEvent = {
  id: string
  company: string
  subject: string
  stage: Stage
  receivedAt: string
}

// a new internship posting from the trackers
export type Posting = {
  id: string
  role: string
  company: string
  location: string
  url: string
  match: number
  resume: string
  postedAt: string
}

// one stock i own
export type Holding = {
  ticker: string
  price: number
  prevClose: number
  note?: string
}

// what the model thinks about one stock
export type Signal = {
  ticker: string
  horizonDays: number
  probUp: number
  threshold: number
  sentiment: number
  headlines: number
  paperPnlPct: number
  summary: string
}

// something on today's calendar
export type CalendarItem = {
  id: string
  time: string
  title: string
  kind: 'class' | 'work' | 'gym' | 'due' | 'other'
}

// a deadline worth a big countdown
export type Deadline = {
  title: string
  detail: string
  dueAt: string
}

// a server or site i keep an eye on
export type ServerStatus = {
  name: string
  online: boolean
  detail: string
}

// everything the dashboard needs in one shape
export type DashboardData = {
  isSample: boolean
  location: string
  tempF: number
  pipeline: Pipeline
  mail: MailEvent[]
  postings: Posting[]
  holdings: Holding[]
  signal: Signal
  calendar: CalendarItem[]
  deadline: Deadline
  servers: ServerStatus[]
}
