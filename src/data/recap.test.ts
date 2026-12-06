import { describe, expect, it } from 'vitest'
import { weekRecap, weekStart } from './recap'
import { buildDashboard, type Tables } from './build'

// a database with nothing in it
const empty = (): Tables => ({
  job_summary: [], job_changes: [], postings: [], review_items: [], holdings: [], account_balances: [], watchlist: [], quotes: [],
  price_history: [], news: [], earnings: [], rankings: [], bot_picks: [], model_versions: [], bot_equity: [], bot_orders: [], calendar_events: [], assignments: [],
  golf_deals: [], ships: [], proposals: [], reports: [], sync_status: [],
})

// a sunday evening, local time
const sunday = new Date(2026, 11, 6, 20, 0).getTime()

describe('weekRecap', () => {
  // the week starts on the monday before
  it('finds the monday', () => {
    expect(weekStart(sunday).getDate()).toBe(30)
    expect(weekStart(sunday).getDay()).toBe(1)
  })

  // an empty week is all zeros and dashes
  it('handles no data', () => {
    const r = weekRecap(buildDashboard(empty(), sunday), sunday)
    expect(r).toMatchObject({ applied: 0, moves: 0, botPct: null, spyPct: null, schoolDue: 0, schoolDone: 0 })
  })

  // only this week's moves, the bot against spy, and this week's school work count
  it('adds up the week', () => {
    const t = empty()
    // day 25 is in november, 1 and 3 are in december
    const at = (d: number) => new Date(2026, d > 20 ? 10 : 11, d, 12).toISOString()
    t.job_changes = [
      { id: '1', title: 'A', to_status: 'applied', changed_at: at(25) },
      { id: '2', title: 'B', to_status: 'applied', changed_at: at(1) },
      { id: '3', title: 'C', to_status: 'interview', changed_at: at(3) },
    ]
    t.bot_equity = [
      { day: '2026-11-27', equity: 100000, spy_close: 500 },
      { day: '2026-12-04', equity: 102000, spy_close: 505 },
    ]
    t.assignments = [
      { id: 'a', title: 'x', due_at: new Date(2026, 11, 2, 12).toISOString(), submitted: true },
      { id: 'b', title: 'y', due_at: new Date(2026, 11, 4, 12).toISOString(), submitted: false },
      { id: 'c', title: 'z', due_at: new Date(2026, 11, 20, 12).toISOString(), submitted: false },
    ]
    const r = weekRecap(buildDashboard(t, sunday), sunday)
    expect(r).toMatchObject({ applied: 1, moves: 2, interviews: 1, botPct: 2, spyPct: 1, schoolDue: 2, schoolDone: 1 })
  })
})
