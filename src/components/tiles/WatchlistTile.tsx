import { useRef, useState } from 'react'
import { X, ArrowUp, ArrowDown } from 'lucide-react'
import Tile from '../Tile'
import AppLink from '../AppLink'
import { HoldButton } from '../../ui'
import { stockApp } from '../../lib/apps'
import { gsap, useGSAP, reducedMotion } from '../../lib/motion'
import { money, signedPct } from '../../lib/format'
import { marketClosedNote } from '../../lib/market-closed'
import { byBiggestMove, dayMove } from '../../data/movers'
import type { Holding, Watch } from '../../data/types'

// one price that flashes green or red whenever it changes
function Price({ value }: { value: number | null }) {
  const el = useRef<HTMLDivElement>(null)
  const last = useRef(value)

  useGSAP(
    () => {
      const went = (value ?? 0) - (last.current ?? 0)
      last.current = value
      if (!el.current || went === 0 || reducedMotion()) return
      gsap.fromTo(el.current, { color: went > 0 ? '#B6F5DA' : '#FFC4C4' }, { color: '#EEF2F8', duration: 1.2, ease: 'power2.out' })
    },
    { dependencies: [value] },
  )

  return <div ref={el} className="text-lg tabular-nums">{value == null ? '—' : money(value)}</div>
}

type Props = {
  holdings: Holding[]
  watchlist: Watch[]
  source: string
  // missing in sample mode, where the list can't be edited
  onAdd?: (ticker: string) => Promise<boolean>
  onRemove?: (ticker: string) => Promise<boolean>
}

// a card per stock with price and today's change, plus the extra tickers i'm watching
export default function WatchlistTile({ holdings, watchlist, source, onAdd, onRemove }: Props) {
  const [ticker, setTicker] = useState('')
  const [busy, setBusy] = useState(false)

  // everything in one grid, biggest mover today first
  const cards = byBiggestMove([
    ...holdings.map(h => ({ ticker: h.ticker, price: h.price, prevClose: h.prevClose, note: h.note, watched: false })),
    ...watchlist.map(w => ({ ticker: w.ticker, price: w.price, prevClose: w.prevClose, note: 'watching', watched: true })),
  ])

  // a quiet line on weekends and holidays so flat prices don't look broken
  const closed = marketClosedNote()

  // adds a ticker after checking it looks like one
  async function add(e: React.FormEvent) {
    e.preventDefault()
    const t = ticker.trim().toUpperCase()
    if (!/^[A-Z.-]{1,10}$/.test(t) || !onAdd) return
    setBusy(true)
    if (await onAdd(t)) setTicker('')
    setBusy(false)
  }

  return (
    <Tile cols={2} label="Watchlist" aside={source}>
      {closed && <p className="m-0 text-xs text-ink-soft">{closed}</p>}
      <ul className="relative m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3">
        {cards.map(c => {
          const pct = dayMove(c.price, c.prevClose)
          return (
            <li key={c.ticker} className="relative rounded-xl bg-glass p-3 font-mono">
              <div className="flex min-w-0 justify-between gap-1 font-medium">
                {/* the ticker opens the stock in robinhood */}
                <AppLink to={stockApp(c.ticker)} label={`Open ${c.ticker} in Robinhood`} className="-m-1 shrink-0 p-1 text-ink no-underline hover:underline">{c.ticker}</AppLink>
                {c.note && <span className="min-w-0 truncate font-sans text-[11px] text-ink-soft">{c.note}</span>}
              </div>
              <Price value={c.price} />
              {/* right padding keeps the percent clear of the remove button */}
              <div className={`flex items-center gap-0.5 text-xs ${c.watched && onRemove ? 'pr-11' : ''}`} style={{ color: pct == null ? undefined : pct >= 0 ? 'var(--up)' : 'var(--down)' }}>
                {/* small arrow for up or down */}
                {pct != null && (pct >= 0 ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
                {pct == null ? 'no quote yet' : signedPct(pct)}
              </div>
              {c.watched && onRemove && (
                // removing is a hold so a stray tap doesn't drop a stock
                <HoldButton label={`Hold to stop watching ${c.ticker}`} onConfirm={() => onRemove(c.ticker)} wrapClassName="absolute bottom-1 right-1" className="grid size-11 place-items-center rounded-lg text-ink-soft hover:text-ink">
                  <X size={14} aria-hidden="true" />
                </HoldButton>
              )}
            </li>
          )
        })}
      </ul>
      {onAdd && (
        <form onSubmit={add} className="relative flex gap-2">
          <label className="sr-only" htmlFor="watch-add">Ticker to watch</label>
          <input
            id="watch-add"
            value={ticker}
            onChange={e => setTicker(e.target.value)}
            placeholder="Add a ticker"
            maxLength={10}
            autoCapitalize="characters"
            className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-glass-edge bg-paper px-3 font-mono uppercase text-ink placeholder:normal-case placeholder:text-ink-soft"
          />
          <button type="submit" disabled={busy} className="min-h-11 rounded-[10px] bg-blue px-4 font-semibold text-on-blue disabled:opacity-60">Watch</button>
        </form>
      )}
    </Tile>
  )
}
