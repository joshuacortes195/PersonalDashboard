// the pages in the menu
export const VIEWS = ['Overview', 'Jobs', 'Markets', 'AI desk', 'School', 'Golf'] as const
export type View = (typeof VIEWS)[number]

// every tile the dashboard knows how to draw
export type TileId =
  | 'applications' | 'portfolio' | 'today' | 'postings' | 'review' | 'changes' | 'ai' | 'bot'
  | 'deadline' | 'watchlist' | 'holdings' | 'news' | 'school' | 'golf' | 'ships' | 'ideas' | 'report' | 'recap' | 'interview'

// a group of related tiles under one small heading
// cols is how many grid columns the group gets on a laptop, picked so its tiles fill the row
export type Section = { title: string; tiles: TileId[]; cols?: 2 | 3 | 4 }

// what each page shows, grouped so related things sit together and the overview stays light
export const LAYOUTS: Record<View, Section[]> = {
  Overview: [
    { title: 'Right now', tiles: ['deadline', 'today'], cols: 3 },
    { title: 'Money', tiles: ['portfolio', 'ai'], cols: 3 },
    { title: 'Interview', tiles: ['interview'], cols: 2 },
    { title: 'Job hunt', tiles: ['applications', 'postings', 'review'], cols: 3 },
    { title: 'This week', tiles: ['recap'], cols: 2 },
    { title: 'Team', tiles: ['ideas', 'ships'], cols: 2 },
  ],
  Jobs: [
    { title: 'Pipeline', tiles: ['applications', 'deadline', 'changes'] },
    { title: 'Interview', tiles: ['interview'], cols: 2 },
    { title: 'Inbox', tiles: ['review'], cols: 2 },
    { title: 'Openings', tiles: ['postings'], cols: 2 },
  ],
  Markets: [
    { title: 'My accounts', tiles: ['portfolio', 'holdings'], cols: 3 },
    { title: 'Watching', tiles: ['watchlist', 'news'] },
  ],
  'AI desk': [
    { title: 'Paper account', tiles: ['ai'], cols: 2 },
    { title: 'This week', tiles: ['bot'], cols: 2 },
    { title: 'Research', tiles: ['report'], cols: 2 },
    { title: 'Headlines', tiles: ['news'], cols: 2 },
  ],
  School: [
    { title: 'Right now', tiles: ['deadline', 'today'], cols: 3 },
    { title: 'Coming up', tiles: ['school'], cols: 2 },
  ],
  Golf: [{ title: 'Tee times', tiles: ['golf'], cols: 2 }],
}

// reads ?view= from the address, so a tapped alert opens the right page
export function viewFromUrl(): View {
  const v = new URLSearchParams(window.location.search).get('view')
  return (VIEWS as readonly string[]).includes(v ?? '') ? (v as View) : 'Overview'
}
