import { money, signedPct } from '../lib/format'
import type { Holding } from '../data/types'

// the strip of prices that scrolls forever across the top, pauses when you hover it
export default function TickerTape({ holdings }: { holdings: Holding[] }) {
  // the list repeats so the loop never shows a gap when it wraps around
  const loop = [...holdings, ...holdings, ...holdings, ...holdings]

  return (
    <div className="overflow-hidden border-y border-line py-2 font-mono text-[13px]" aria-label="Stock ticker">
      <div className="tape flex w-max gap-8">
        {loop.map((h, i) => {
          const pct = ((h.price - h.prevClose) / h.prevClose) * 100
          return (
            <span key={i} aria-hidden={i >= holdings.length}>
              {h.ticker}{' '}
              <span style={{ color: pct >= 0 ? 'var(--up)' : 'var(--down)' }}>
                {money(h.price)} {signedPct(pct)}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
