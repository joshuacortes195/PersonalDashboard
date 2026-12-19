// works out whether the us stock market is shut for the day, and says so in plain words

// a plain calendar day, no time of day
type Day = { y: number; m: number; d: number }

// the nth given weekday of a month (weekday 0 = sunday), or the last one when n is -1
function nthWeekday(y: number, m: number, weekday: number, n: number): number {
  if (n > 0) {
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
    return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
  }
  const lastDate = new Date(Date.UTC(y, m, 0))
  return lastDate.getUTCDate() - ((lastDate.getUTCDay() - weekday + 7) % 7)
}

// easter sunday for a year (anonymous gregorian algorithm), needed for good friday
function easter(y: number): Day {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return { y, m: month, d: day }
}

// moves a date by some days
function shift(day: Day, by: number): Day {
  const t = new Date(Date.UTC(day.y, day.m - 1, day.d + by))
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }
}

const key = (x: Day) => `${x.y}-${x.m}-${x.d}`
const weekdayOf = (x: Day) => new Date(Date.UTC(x.y, x.m - 1, x.d)).getUTCDay()

// the days the exchange is shut for a holiday in a year, with weekend holidays moved like the exchange does
function holidays(y: number): Set<string> {
  const fixed = (m: number, d: number): Day => {
    const day = { y, m, d }
    const wd = weekdayOf(day)
    if (wd === 6) return shift(day, -1)
    if (wd === 0) return shift(day, 1)
    return day
  }
  const list: Day[] = [
    { y, m: 1, d: nthWeekday(y, 1, 1, 3) },
    { y, m: 2, d: nthWeekday(y, 2, 1, 3) },
    shift(easter(y), -2),
    { y, m: 5, d: nthWeekday(y, 5, 1, -1) },
    fixed(6, 19),
    fixed(7, 4),
    { y, m: 9, d: nthWeekday(y, 9, 1, 1) },
    { y, m: 11, d: nthWeekday(y, 11, 4, 4) },
    fixed(12, 25),
  ]
  // new year's on a sunday moves to monday, on a saturday the exchange just stays open the friday before
  const ny = { y, m: 1, d: 1 }
  if (weekdayOf(ny) !== 6) list.push(fixed(1, 1))
  return new Set(list.map(key))
}

// true when the market is shut all day
export function isMarketClosedDay(day: Day): boolean {
  const wd = weekdayOf(day)
  if (wd === 0 || wd === 6) return true
  // a holiday can land in the next year's list too (new year's on a saturday is not one)
  return holidays(day.y).has(key(day))
}

// today's date in new york, since that's the clock the market keeps
function newYorkDay(now: Date): Day {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now)
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value)
  return { y: get('year'), m: get('month'), d: get('day') }
}

const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// 'markets closed, prices from Friday' on a closed day, or null when the market is open
export function marketClosedNote(now: Date = new Date()): string | null {
  const today = newYorkDay(now)
  if (!isMarketClosedDay(today)) return null
  // walk back to the last day the market traded
  let last = shift(today, -1)
  for (let i = 0; i < 10 && isMarketClosedDay(last); i++) last = shift(last, -1)
  return `markets closed, prices from ${NAMES[weekdayOf(last)]}`
}
