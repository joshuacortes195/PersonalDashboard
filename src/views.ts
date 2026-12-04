// the pages in the menu
export const VIEWS = ['Overview', 'Jobs', 'Markets', 'AI desk', 'School', 'Activity'] as const
export type View = (typeof VIEWS)[number]

// every tile the dashboard knows how to draw
export type TileId =
  | 'applications' | 'portfolio' | 'today' | 'postings' | 'review' | 'changes' | 'ai' | 'bot'
  | 'deadline' | 'watchlist' | 'holdings' | 'news' | 'school' | 'activity' | 'golf'

// which tiles show on each page, in order
export const LAYOUTS: Record<View, TileId[]> = {
  Overview: ['applications', 'portfolio', 'today', 'postings', 'review', 'ai', 'deadline', 'activity', 'watchlist'],
  Jobs: ['applications', 'deadline', 'review', 'postings', 'changes'],
  Markets: ['portfolio', 'holdings', 'watchlist', 'news'],
  'AI desk': ['ai', 'bot', 'news'],
  School: ['today', 'deadline', 'school'],
  Activity: ['activity', 'golf'],
}

// reads ?view= from the address, so a tapped alert opens the right page
export function viewFromUrl(): View {
  const v = new URLSearchParams(window.location.search).get('view')
  return (VIEWS as readonly string[]).includes(v ?? '') ? (v as View) : 'Overview'
}
