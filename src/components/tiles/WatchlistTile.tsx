import { useRef } from 'react'
import Tile from '../Tile'
import { gsap, useGSAP, reducedMotion } from '../../lib/motion'
import { money, signedPct } from '../../lib/format'
import type { Holding } from '../../data/types'

// one price that flashes green or red whenever it changes
function Price({ value }: { value: number }) {
  const el = useRef<HTMLDivElement>(null)
  const last = useRef(value)

  useGSAP(
    () => {
      const went = value - last.current
      last.current = value
      if (!el.current || went === 0 || reducedMotion()) return
      gsap.fromTo(el.current, { color: went > 0 ? '#B6F5DA' : '#FFC4C4' }, { color: '#EEF2F8', duration: 1.2, ease: 'power2.out' })
    },
    { dependencies: [value] },
  )

  return <div ref={el} className="text-lg tabular-nums">{money(value)}</div>
}

// a small card per stock with its price and today's change
export default function WatchlistTile({ holdings, source }: { holdings: Holding[]; source: string }) {
  return (
    <Tile cols={2} label="Watchlist" aside={source}>
      <ul className="relative m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3">
        {holdings.map(h => {
          const pct = ((h.price - h.prevClose) / h.prevClose) * 100
          return (
            <li key={h.ticker} className="rounded-xl bg-glass p-3 font-mono">
              <div className="flex justify-between font-medium">
                {h.ticker}
                {h.note && <span className="font-sans text-[11px] text-ink-soft">{h.note}</span>}
              </div>
              <Price value={h.price} />
              <div className="text-xs" style={{ color: pct >= 0 ? 'var(--up)' : 'var(--down)' }}>{signedPct(pct)}</div>
            </li>
          )
        })}
      </ul>
    </Tile>
  )
}
