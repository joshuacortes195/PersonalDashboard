import { useState } from 'react'
import Tile from '../Tile'
import CountUp from '../motion/CountUp'
import { signedPct } from '../../lib/format'
import type { BotPerformance, Signal } from '../../data/types'

// the model's read on my stocks tonight, plus how the paper bot is doing
export default function AiDeskTile({ signals, bot }: { signals: Signal[]; bot: BotPerformance }) {
  // the signal on screen, the strongest one first
  const [pick, setPick] = useState(0)
  const [why, setWhy] = useState(false)
  const signal = signals[pick] ?? null

  if (!signal) {
    return (
      <Tile tone="violet" cols={2} label="AI desk" aside="paper trading">
        <p className="relative m-0 leading-relaxed">No signals yet. They show up the first weeknight after the AI desk action runs.</p>
      </Tile>
    )
  }

  // the three big numbers across the middle
  const stats = [
    { label: `${signal.ticker} up, ${signal.horizonDays}d`, value: signal.probUp, format: (n: number) => n.toFixed(2) },
    { label: 'Headline mood', value: signal.sentiment ?? 0, format: (n: number) => (signal.sentiment == null ? 'none' : `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}`) },
    { label: 'Paper bot', value: bot.botPct ?? 0, format: (n: number) => (bot.botPct == null ? 'n/a' : signedPct(n, 1)) },
  ]

  return (
    <Tile tone="violet" cols={2} label="AI desk" aside="paper trading">
      {/* the light that sweeps down the tile */}
      <div aria-hidden="true" className="scan pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-linear-to-b from-transparent via-white/15 to-transparent" />
      <div className="relative grid grid-cols-3 gap-3">
        {stats.map((s, i) => (
          <div key={s.label}>
            <div className="text-[13px]">{s.label}</div>
            <CountUp value={s.value} format={s.format} delay={0.2 + i * 0.1} className="text-[clamp(24px,3vw,34px)] font-bold" />
          </div>
        ))}
      </div>
      {bot.spyPct != null && <p className="relative m-0 text-[13px]">SPY did {signedPct(bot.spyPct, 1)} over the same time.</p>}
      {why && <p className="relative m-0 leading-relaxed">{signal.summary}</p>}
      <div className="relative flex flex-wrap gap-2">
        <button type="button" onClick={() => setWhy(w => !w)} aria-expanded={why} className="min-h-11 rounded-[10px] bg-white px-4 font-semibold text-[#2A1A80] transition-transform duration-200 active:scale-[0.97]">
          {why ? 'Hide reasoning' : 'Why this signal?'}
        </button>
        {signals.length > 1 && (
          <button type="button" onClick={() => setPick(p => (p + 1) % signals.length)} className="min-h-11 rounded-[10px] border border-white/50 px-4 font-semibold transition-transform duration-200 active:scale-[0.97]">
            Next stock
          </button>
        )}
      </div>
    </Tile>
  )
}
