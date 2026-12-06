// works out which paper bot moments are worth a push, from the daily equity rows

export type EquityDay = { day: string; equity: number; spy_close: number }

export type Milestone = { key: string; title: string; body: string }

// how far the bot has to move past spy, in percentage points, before it counts as ahead or behind
export const LEAD_MARGIN = 0.5

const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`

// the bot and spy since the first day, in percent
function sinceStart(rows: EquityDay[]) {
  const first = rows[0]
  const last = rows[rows.length - 1]
  return {
    bot: (last.equity / first.equity - 1) * 100,
    spy: (last.spy_close / first.spy_close - 1) * 100,
  }
}

// biggest fall from a peak up to the given row, in percent (a negative number)
export function worstDrop(rows: EquityDay[]) {
  let peak = -Infinity
  let worst = 0
  for (const r of rows) {
    peak = Math.max(peak, r.equity)
    worst = Math.min(worst, (r.equity / peak - 1) * 100)
  }
  return worst
}

// compares today with yesterday: pulling ahead of spy, falling behind it, or a new worst drop
export function milestones(rows: EquityDay[]): Milestone[] {
  // needs a few days before the numbers mean anything
  if (rows.length < 5) return []
  const sorted = [...rows].sort((a, b) => a.day.localeCompare(b.day))
  const today = sorted[sorted.length - 1]
  const before = sorted.slice(0, -1)
  const now = sinceStart(sorted)
  const prev = sinceStart(before)
  const gap = now.bot - now.spy
  const prevGap = prev.bot - prev.spy
  const out: Milestone[] = []

  if (prevGap < LEAD_MARGIN && gap >= LEAD_MARGIN) {
    out.push({ key: `ahead:${today.day}`, title: 'The bot pulled ahead of SPY', body: `Bot ${pct(now.bot)} against SPY ${pct(now.spy)} since it started.` })
  } else if (prevGap > -LEAD_MARGIN && gap <= -LEAD_MARGIN) {
    out.push({ key: `behind:${today.day}`, title: 'The bot fell behind SPY', body: `Bot ${pct(now.bot)} against SPY ${pct(now.spy)} since it started.` })
  }

  // only counts when the drop is deeper than anything before and big enough to notice
  const dropNow = worstDrop(sorted)
  const dropBefore = worstDrop(before)
  if (dropNow < dropBefore - 0.1 && dropNow <= -2) {
    out.push({ key: `drop:${today.day}`, title: 'New worst drop for the bot', body: `Down ${Math.abs(dropNow).toFixed(1)}% from its peak, the deepest so far.` })
  }
  return out
}
