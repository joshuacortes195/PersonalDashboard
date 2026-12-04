// the pages in the menu
export const VIEWS = ['Overview', 'Jobs', 'Markets', 'AI desk', 'School', 'Servers'] as const
export type View = (typeof VIEWS)[number]

// every tile the dashboard knows how to draw
export type TileId = 'applications' | 'portfolio' | 'today' | 'postings' | 'ai' | 'deadline' | 'servers' | 'watchlist'

// which tiles show on each page, in order
export const LAYOUTS: Record<View, TileId[]> = {
  Overview: ['applications', 'portfolio', 'today', 'postings', 'ai', 'deadline', 'servers', 'watchlist'],
  Jobs: ['applications', 'deadline', 'postings', 'today'],
  Markets: ['portfolio', 'watchlist', 'ai'],
  'AI desk': ['ai', 'portfolio', 'watchlist'],
  School: ['today', 'deadline'],
  Servers: ['servers'],
}
