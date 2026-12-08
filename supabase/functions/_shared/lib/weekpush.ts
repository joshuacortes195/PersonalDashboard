// builds the sunday evening recap push from the week's numbers

export const RECAP_TZ = 'America/Los_Angeles'

export type WeekNumbers = {
  applied: number
  interviews: number
  moves: number
  // the bot and spy this week in percent, null when there isn't enough data
  botPct: number | null
  spyPct: number | null
  schoolDue: number
  schoolDone: number
}

// the day of the week (0 is sunday) and the hour on my clock
export function clockIn(now: Date, timeZone = RECAP_TZ) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now)
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? ''
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')), hour: Number(get('hour')) }
}

// a plain date on my clock, like 2026-12-06
export function dateIn(now: Date, timeZone = RECAP_TZ): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

// the push text, or null when the week was empty so nothing gets sent
export function recapPush(w: WeekNumbers): { title: string; body: string } | null {
  const bits: string[] = []
  if (w.applied) bits.push(`${plural(w.applied, 'application')} sent`)
  if (w.interviews) bits.push(plural(w.interviews, 'interview'))
  if (!w.applied && !w.interviews && w.moves) bits.push(`${plural(w.moves, 'job move')}`)
  if (w.botPct !== null && w.spyPct !== null) bits.push(`bot ${pct(w.botPct)} vs SPY ${pct(w.spyPct)}`)
  if (w.schoolDue) bits.push(`${w.schoolDone} of ${w.schoolDue} school items handed in`)
  if (!bits.length) return null
  return { title: 'Your week', body: bits.join(' · ') }
}
