import type { SupabaseClient } from '@supabase/supabase-js'
import { mock } from './mock'
import { buildDashboard, type Tables } from './build'
import type { DashboardData } from './types'

// each table, with how it's sorted and how many rows the page needs
const QUERIES: { [K in keyof Tables]: { order?: [string, boolean]; limit?: number; since?: [string, number] } } = {
  job_summary: {},
  job_changes: { order: ['changed_at', false], limit: 20 },
  // the whole recent list, so the best fits aren't cut off by the newest ones
  postings: { order: ['posted_at', false], limit: 300 },
  review_items: { order: ['received_at', false], limit: 20 },
  holdings: {},
  account_balances: {},
  watchlist: { order: ['added_at', true] },
  quotes: {},
  price_history: { since: ['day', 60] },
  news: { order: ['published_at', false], limit: 40 },
  earnings: {},
  // the newest night's ranking comes first, about 510 rows a night
  rankings: { order: ['as_of', false], limit: 600 },
  bot_picks: { order: ['week', false], limit: 80 },
  model_versions: { order: ['created_at', false], limit: 14 },
  bot_equity: { order: ['day', true] },
  bot_orders: { order: ['submitted_at', false], limit: 10 },
  calendar_events: { order: ['starts_at', true], limit: 200 },
  assignments: { order: ['due_at', true], limit: 60 },
  golf_deals: { order: ['received_at', false], limit: 40 },
  ships: { order: ['updated_at', false], limit: 20 },
  proposals: { order: ['created_at', false], limit: 30 },
  // the last couple of months of sunday reports
  reports: { order: ['week_of', false], limit: 8 },
  // the newest drafts first, the tile shows today's and any sent in the last few days
  outreach_drafts: { order: ['created_at', false], limit: 60 },
  sync_status: {},
}

// reads every table the tiles need in one go
async function loadTables(db: SupabaseClient): Promise<Tables> {
  const names = Object.keys(QUERIES) as (keyof Tables)[]
  const results = await Promise.all(
    names.map(async name => {
      const q = QUERIES[name]
      let req = db.from(name).select('*')
      if (q.since) req = req.gte(q.since[0], new Date(Date.now() - q.since[1] * 86400_000).toISOString().slice(0, q.since[0] === 'day' ? 10 : undefined))
      if (q.order) req = req.order(q.order[0], { ascending: q.order[1] })
      if (q.limit) req = req.limit(q.limit)
      const { data, error } = await req
      if (error) throw new Error(`${name}: ${error.message}`)
      return [name, data ?? []] as const
    }),
  )
  return Object.fromEntries(results) as unknown as Tables
}

// gets everything the dashboard shows, the sample data when there's no database
export async function loadDashboard(db: SupabaseClient | null): Promise<DashboardData> {
  if (!db) {
    await new Promise(r => setTimeout(r, 300))
    return structuredClone(mock)
  }
  return buildDashboard(await loadTables(db))
}

// every table that should make the page refresh when it changes
export const LIVE_TABLES = ['quotes', 'postings', 'review_items', 'job_summary', 'holdings', 'golf_deals', 'ships', 'proposals', 'reports', 'outreach_drafts'] as const
