import type { Deadline } from '../data/types'

// where each tile opens: the real app on my phone when it has one, the website otherwise

// app is what the phone opens (the app itself), web is what a laptop opens since it has no apps
export type AppTarget = { name: string; app?: string; web: string | null }

const RESUMEFIT = 'https://resumefit-three.vercel.app'

// apps that don't publish a link of their own open through a shortcut named "Open <app>" on my phone,
// which is just the Shortcuts "Open App" step. text rides along so a shortcut can use it later, like a ticker
export const viaShortcut = (app: string, text?: string) =>
  `shortcuts://run-shortcut?name=${encodeURIComponent(`Open ${app}`)}${text ? `&input=text&text=${encodeURIComponent(text)}` : ''}`

export const APPS = {
  robinhood: { name: 'Robinhood', app: viaShortcut('Robinhood'), web: 'https://robinhood.com/account' },
  vanguard: { name: 'Vanguard', app: viaShortcut('Vanguard'), web: 'https://dashboard.web.vanguard.com/' },
  // alpaca and resumefit have no phone app, so these are websites everywhere
  alpaca: { name: 'Alpaca', web: 'https://app.alpaca.markets/paper/dashboard/overview' },
  github: { name: 'GitHub', app: viaShortcut('GitHub'), web: 'https://github.com/joshuacortes195?tab=repositories' },
  tracker: { name: 'ResumeFit', web: `${RESUMEFIT}/tracker` },
  jobs: { name: 'ResumeFit', web: `${RESUMEFIT}/jobs` },
} satisfies Record<string, AppTarget>

// picks the brokerage app from an account's name, like "Robinhood Individual"
export function accountApp(name: string): AppTarget | null {
  if (/robinhood/i.test(name)) return APPS.robinhood
  if (/vanguard/i.test(name)) return APPS.vanguard
  return null
}

// a stock opens the robinhood app on the phone (the ticker goes along to the shortcut), its robinhood page on a laptop
export const stockApp = (ticker: string): AppTarget => ({
  name: 'Robinhood',
  app: viaShortcut('Robinhood', ticker.toUpperCase()),
  web: `https://robinhood.com/stocks/${encodeURIComponent(ticker.toUpperCase())}`,
})

// a canvas page opened in the canvas student app on the phone, the same page in the browser on a laptop
export function canvasApp(url: string | null): AppTarget | null {
  if (!url || !/^https:\/\//.test(url)) return null
  return { name: 'Canvas', app: url.replace(/^https:\/\//, 'canvas-courses://'), web: url }
}

// canvas's home page for my school, taken from any assignment link
export function canvasHome(urls: (string | null)[]): AppTarget | null {
  const first = urls.find(u => u && /^https:\/\//.test(u))
  return first ? canvasApp(new URL(first).origin + '/') : null
}

// apple calendar opened to a day, it counts seconds from the start of 2001. only works on an iphone, so no website
export const calendarApp = (at: number): AppTarget => ({ name: 'Calendar', app: `calshow:${Math.floor(at / 1000) - 978307200}`, web: null })

// where the item lives: the posting for a job (or the tracker), canvas for school work
export function dueTarget(d: Deadline, assignments: { url: string | null }[]): AppTarget | null {
  if (d.kind === 'job') return d.url && /^https:\/\//.test(d.url) ? { name: 'Posting', web: d.url } : APPS.tracker
  return canvasHome(assignments.map(a => a.url))
}
