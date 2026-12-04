import Tile from '../Tile'
import CountUp from '../motion/CountUp'
import { signedPct } from '../../lib/format'
import type { Signal } from '../../data/types'

// the model's read on one stock, paper trading only
export default function AiDeskTile({ signal }: { signal: Signal }) {
  const clears = signal.probUp >= signal.threshold

  // the three big numbers across the middle
  const stats = [
    { label: `${signal.ticker} up, ${signal.horizonDays}d`, value: signal.probUp, format: (n: number) => n.toFixed(2) },
    { label: 'Sentiment', value: signal.sentiment, format: (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}` },
    { label: 'Paper P&L', value: signal.paperPnlPct, format: (n: number) => signedPct(n, 1) },
  ]

  return (
    <Tile tone="violet" cols={2} label="AI desk" aside="paper trading">
      {/* the light that sweeps down the tile */}
      <div aria-hidden="true" className="scan pointer-events-none absolute inset-x-0 top-0 h-[30%] bg-linear-to-b from-transparent via-white/15 to-transparent" />
      <div className="relative grid grid-cols-3 gap-3">
        {stats.map((s, i) => (
          <div key={s.label}>
            <div className="text-[13px]">{s.label}</div>
            <CountUp value={s.value} format={s.format} delay={0.2 + i * 0.1} className="text-[34px] font-bold" />
          </div>
        ))}
      </div>
      <p className="relative m-0 leading-relaxed">
        {clears ? 'Clears your threshold. ' : ''}
        {signal.summary}
      </p>
      <div className="relative flex flex-wrap gap-2">
        <button type="button" className="min-h-11 rounded-[10px] bg-white px-4 font-semibold text-[#2A1A80] transition-transform duration-200 active:scale-[0.97]">
          Why this signal?
        </button>
        <button type="button" className="min-h-11 rounded-[10px] border border-white/50 px-4 font-semibold transition-transform duration-200 active:scale-[0.97]">
          Paper trade
        </button>
      </div>
    </Tile>
  )
}
