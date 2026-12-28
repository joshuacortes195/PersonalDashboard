// the pages in the menu
export const VIEWS = ['Overview', 'Jobs', 'Markets', 'AI desk', 'School'] as const
export type View = (typeof VIEWS)[number]

// every tile the dashboard knows how to draw
export type TileId =
  | 'applications' | 'portfolio' | 'today' | 'postings' | 'review' | 'changes' | 'ai' | 'bot'
  | 'deadline' | 'watchlist' | 'holdings' | 'news' | 'school' | 'ships' | 'ideas' | 'report' | 'recap' | 'interview' | 'outreach'
  | 'autoapply'

// a group of related tiles under one small heading
// cols is how many grid columns the group gets on a laptop, picked so its tiles fill the row
export type Section = { title: string; tiles: TileId[]; cols?: 2 | 3 | 4 }

// what each page shows, grouped so related things sit together and the overview stays light
export const LAYOUTS: Record<View, Section[]> = {
  Overview: [
    { title: 'Right now', tiles: ['deadline', 'today'], cols: 3 },
    { title: 'Money', tiles: ['portfolio', 'ai'], cols: 3 },
    { title: 'Interview', tiles: ['interview'], cols: 2 },
    { title: 'Job hunt', tiles: ['applications', 'postings'], cols: 3 },
    { title: 'Inbox', tiles: ['review'], cols: 2 },
    { title: 'This week', tiles: ['recap'], cols: 2 },
    { title: 'Team', tiles: ['ideas', 'ships'], cols: 2 },
  ],
  Jobs: [
    { title: 'Pipeline', tiles: ['applications', 'deadline', 'changes'] },
    { title: 'Interview', tiles: ['interview'], cols: 2 },
    { title: 'Inbox', tiles: ['review'], cols: 2 },
    { title: 'Openings', tiles: ['postings'], cols: 2 },
    { title: 'Auto Apply', tiles: ['autoapply'], cols: 2 },
    { title: 'Reach out', tiles: ['outreach'], cols: 2 },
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
}


// where the app remembers the last page i was on
const LAST_KEY = 'hq-last-view'

// turns any text into a page name, or null when it isn't one
export const asView = (v: string | null | undefined): View | null =>
  (VIEWS as readonly string[]).includes(v ?? '') ? (v as View) : null

// where the app remembers the page i pinned to open on
const PIN_KEY = 'hq-pinned-view'

// the page i pinned, or null when nothing is pinned
export function pinnedView(): View | null {
  try {
    return asView(localStorage.getItem(PIN_KEY))
  } catch {
    return null
  }
}

// pins a page, or unpins it when it was already the pinned one. returns what is pinned now
export function togglePin(v: View): View | null {
  const next = pinnedView() === v ? null : v
  try {
    if (next) localStorage.setItem(PIN_KEY, next)
    else localStorage.removeItem(PIN_KEY)
  } catch {
    return pinnedView()
  }
  return next
}

// the page to open on: a link from a push wins, then the pinned page, then the page i used last, then overview
export function startView(): View {
  const fromLink = asView(new URLSearchParams(window.location.search).get('view'))
  if (fromLink) return fromLink
  const pinned = pinnedView()
  if (pinned) return pinned
  try {
    return asView(localStorage.getItem(LAST_KEY)) ?? 'Overview'
  } catch {
    return 'Overview'
  }
}

// remembers the page for next time, storage can be blocked so it fails quietly
export function rememberView(v: View) {
  try {
    localStorage.setItem(LAST_KEY, v)
  } catch {
    // nothing to do
  }
}
