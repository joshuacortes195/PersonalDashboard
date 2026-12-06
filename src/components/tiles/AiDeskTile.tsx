import { useState } from 'react'
import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import CountUp from '../motion/CountUp'
import { Private } from '../../lib/privacy'
import { signedPct } from '../../lib/format'
import type { BotPerformance } from '../../data/types'

// whole dollars with a sign, like +$1,240
const signedMoney = (n: number) => `${n >= 0 ? '+' : '−'}$${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 })}`

// two lines on one chart: the bot's account and the same money in spy
function EquityChart({ curve }: { curve: BotPerformance['curve'] }) {
  const w = 320
  const h = 90
  const values = curve.flatMap(p => [p.bot, p.spy])
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo || 1
  // turns a list of values into an svg path across the chart
  const path = (key: 'bot' | 'spy') =>
    curve.map((p, i) => `${i ? 'L' : 'M'}${((i / (curve.length - 1)) * w).toFixed(1)},${(h - 4 - ((p[key] - lo) / span) * (h - 8)).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="relative h-[90px] w-full" role="img" aria-label="Paper bot value compared with the same money in SPY">
      <path d={path('spy')} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
      <path d={path('bot')} fill="none" stroke="#C9BCFF" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

// how the paper bot is doing: this week, since the start, and next to just buying spy.
// compact is the overview version: just the numbers, the chart and explainer live on the ai desk page
export default function AiDeskTile({ bot, compact = false }: { bot: BotPerformance; compact?: boolean }) {
  const [explain, setExplain] = useState(false)

  if (bot.equity == null) {
    return (
      <Tile tone="violet" cols={2} label="AI desk" open={APPS.alpaca} aside="paper trading">
        <p className="relative m-0 leading-relaxed">No results yet. The bot logs its account every weeknight and trades on Friday nights.</p>
      </Tile>
    )
  }

  const since = bot.since ? new Date(`${bot.since}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'the start'
  const gap = bot.botPct != null && bot.spyPct != null ? +(bot.botPct - bot.spyPct).toFixed(2) : null

  // the three big numbers across the middle
  const stats = [
    { label: 'This week', value: bot.weekPnl ?? 0, format: (n: number) => (bot.weekPnl == null ? 'n/a' : signedMoney(n)), sub: bot.weekPct == null ? null : signedPct(bot.weekPct, 2), money: true },
    { label: `Since ${since}`, value: bot.botPct ?? 0, format: (n: number) => (bot.botPct == null ? 'n/a' : signedPct(n, 1)), sub: bot.totalPnl == null ? null : signedMoney(bot.totalPnl), money: false },
    { label: 'SPY, same days', value: bot.spyPct ?? 0, format: (n: number) => (bot.spyPct == null ? 'n/a' : signedPct(n, 1)), sub: null, money: false },
  ]

  return (
    <Tile tone="violet" cols={2} label="AI desk" open={APPS.alpaca} aside="paper trading, fake $100k">
      {/* the light that sweeps down the tile */}
      <div aria-hidden="true" className="scan pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-linear-to-b from-transparent via-white/15 to-transparent" />
      <div className="relative grid grid-cols-3 gap-3">
        {stats.map((s, i) => (
          <div key={s.label}>
            <div className="text-[13px] text-ink-soft">{s.label}</div>
            {s.money ? (
              <Private><CountUp value={s.value} format={s.format} delay={0.2 + i * 0.1} className="text-accent text-[clamp(22px,3vw,32px)] font-bold" /></Private>
            ) : (
              <CountUp value={s.value} format={s.format} delay={0.2 + i * 0.1} className={`${i === 1 ? 'text-accent' : ''} text-[clamp(22px,3vw,32px)] font-bold`} />
            )}
            {s.sub && <div className="font-mono text-xs opacity-80">{s.money ? s.sub : <Private>{s.sub}</Private>}</div>}
          </div>
        ))}
      </div>

      {gap != null && (
        <p className="relative m-0 text-[13px]">
          {gap >= 0 ? `Ahead of SPY by ${gap.toFixed(1)} points` : `Behind SPY by ${Math.abs(gap).toFixed(1)} points`}
          {bot.maxDrawdownPct != null && bot.maxDrawdownPct < 0 ? `, worst drop so far ${signedPct(bot.maxDrawdownPct, 1)}` : ''}.
        </p>
      )}

      {!compact && (bot.curve.length > 1 ? (
        <div className="relative">
          <EquityChart curve={bot.curve} />
          <div className="mt-1 flex gap-4 text-xs opacity-90">
            <span><span aria-hidden="true">━</span> Bot</span>
            <span><span aria-hidden="true">┅</span> Same money in SPY</span>
          </div>
        </div>
      ) : (
        <p className="relative m-0 text-[13px] opacity-90">The chart fills in after a few nights of results.</p>
      ))}

      {explain && (
        <p className="relative m-0 leading-relaxed text-[14px]">
          The solid line is the bot's paper account, which started with $100,000 of fake money. The dashed line is what that same
          money would be worth if it had just bought SPY (the whole S&P 500) on day one and done nothing else. When the solid line
          is on top, the bot is beating the market. The plan: after about 3 months, if it's still on top without bigger drops, it's
          worth trusting with real money.
        </p>
      )}
      {!compact && (
        <div className="relative flex flex-wrap gap-2">
          <button type="button" onClick={() => setExplain(e => !e)} aria-expanded={explain} className="min-h-11 rounded-[12px] border border-white/15 bg-white/10 px-4 font-semibold text-ink transition-transform duration-200 active:scale-[0.97]">
            {explain ? 'Got it' : 'What am I looking at?'}
          </button>
        </div>
      )}
    </Tile>
  )
}
