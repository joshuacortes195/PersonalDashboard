// where each tile opens: the real app on my phone when it has one, the website otherwise

// app is the phone app's own address, web is the website (and the fallback when the app isn't there)
export type AppTarget = { name: string; app?: string; web: string | null }

const RESUMEFIT = 'https://resumefit-three.vercel.app'

export const APPS = {
  robinhood: { name: 'Robinhood', app: 'robinhood://', web: 'https://robinhood.com/account' },
  vanguard: { name: 'Vanguard', app: 'vanguard://', web: 'https://dashboard.web.vanguard.com/' },
  alpaca: { name: 'Alpaca', web: 'https://app.alpaca.markets/paper/dashboard/overview' },
  golfnow: { name: 'GolfNow', web: 'https://www.golfnow.com/' },
  github: { name: 'GitHub', web: 'https://github.com/joshuacortes195?tab=repositories' },
  tracker: { name: 'ResumeFit', web: `${RESUMEFIT}/tracker` },
  jobs: { name: 'ResumeFit', web: `${RESUMEFIT}/jobs` },
} satisfies Record<string, AppTarget>

// picks the brokerage app from an account's name, like "Robinhood Individual"
export function accountApp(name: string): AppTarget | null {
  if (/robinhood/i.test(name)) return APPS.robinhood
  if (/vanguard/i.test(name)) return APPS.vanguard
  return null
}

// a stock's page in robinhood, the robinhood app grabs these links and opens the stock itself
export const stockApp = (ticker: string): AppTarget => ({ name: 'Robinhood', web: `https://robinhood.com/stocks/${encodeURIComponent(ticker.toUpperCase())}` })

// a canvas page opened in the canvas student app, falling back to the same page in the browser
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
