import type { DashboardData } from './types'

// what the week looked like, worked out from data the dashboard already has
export type Recap = {
  // the monday the week started on, as a plain date
  since: string
  applied: number
  moves: number
  interviews: number
  // the bot and spy this week, in percent, null until there are two days of data
  botPct: number | null
  spyPct: number | null
  // school work due this week and how much of it is handed in
  schoolDue: number
  schoolDone: number
}

// midnight on the monday of the week that holds this moment
export function weekStart(now: number): Date {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

// a local date like 2026-12-07 (not utc, so the day matches the wall clock)
const plain = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// adds up the week so far (or a finished week, back = 1 is last week): job moves, the bot against spy, and school work
export function weekRecap(data: DashboardData, now = Date.now(), back = 0): Recap {
  const thisMonday = weekStart(now)
  const start = new Date(thisMonday)
  start.setDate(start.getDate() - 7 * back)
  const from = start.getTime()
  const since = plain(start)
  // a finished week stops at the monday after it
  const stop = new Date(start)
  stop.setDate(stop.getDate() + 7)
  const to = back > 0 ? stop.getTime() : Infinity

  // job cards that moved inside the week
  const mine = data.changes.filter(c => { const t = new Date(c.at).getTime(); return t >= from && t < to })

  // the bot and spy from the last close before monday to the last close inside the week
  const curve = data.bot.curve
  const base = [...curve].reverse().find(p => p.day < since) ?? curve[0]
  const inside = back > 0 ? curve.filter(p => p.day < plain(stop)) : curve
  const last = inside[inside.length - 1]
  const ok = base && last && base !== last && last.day >= since
  const pct = (a: number, b: number) => (a ? +(((b / a) - 1) * 100).toFixed(2) : null)

  // assignments due this week, monday to the next monday
  const end = back > 0 ? to : from + 7 * 24 * 3600 * 1000
  const due = data.assignments.filter(a => a.dueAt && new Date(a.dueAt).getTime() >= from && new Date(a.dueAt).getTime() < end)

  return {
    since,
    applied: mine.filter(c => c.to === 'applied').length,
    moves: mine.length,
    interviews: mine.filter(c => c.to === 'interview').length,
    botPct: ok ? pct(base.bot, last.bot) : null,
    spyPct: ok ? pct(base.spy, last.spy) : null,
    schoolDue: due.length,
    schoolDone: due.filter(a => a.submitted).length,
  }
}
