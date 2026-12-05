import Tile from '../Tile'
import CountUp from '../motion/CountUp'
import Sparkline from '../motion/Sparkline'
import { Private } from '../../lib/privacy'
import { money, signedPct } from '../../lib/format'
import type { Account, Holding } from '../../data/types'

type Props = {
  holdings: Holding[]
  accounts: Account[]
  totalValue: number | null
  history: Record<string, number[]>
  // shares the phone row with the applications on the overview
  half?: boolean
}

// what my holdings were worth each of the last days, using today's share counts
function valueLine(holdings: Holding[], history: Record<string, number[]>) {
  const len = Math.min(...holdings.map(h => history[h.ticker]?.length ?? 0))
  if (!Number.isFinite(len) || len < 2) return null
  return Array.from({ length: len }, (_, i) =>
    holdings.reduce((sum, h) => sum + h.quantity * history[h.ticker][history[h.ticker].length - len + i], 0),
  )
}

// how the whole portfolio is doing today, weighted by how much of each stock i hold
export default function PortfolioTile({ holdings, accounts, totalValue, history, half = false }: Props) {
  const now = holdings.reduce((s, h) => s + h.quantity * h.price, 0)
  const before = holdings.reduce((s, h) => s + h.quantity * h.prevClose, 0)
  const pct = before ? ((now - before) / before) * 100 : 0
  const line = valueLine(holdings, history)
  // live prices by ticker, so each account's move today uses the same quotes as the total
  const live = new Map(holdings.map(h => [h.ticker, h]))

  return (
    <Tile tone="blue" half={half} label="Portfolio today" aside={totalValue != null ? <Private>{money(totalValue)}</Private> : undefined}>
      <CountUp value={pct} format={n => signedPct(n, 1)} className="text-accent text-[34px] font-bold leading-none md:text-[52px]" />
      <p className="m-0 text-[13px]">
        <Private>{`${now - before >= 0 ? '+' : '−'}${money(Math.abs(now - before))}`}</Private> today
      </p>
      {line && <Sparkline values={line} color="var(--blue-soft)" delay={0.7} className="h-[60px] w-full" />}
      {accounts.length > 1 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[12px]">
          {accounts.map(a => {
            // what this account's positions did today
            const moved = a.positions.reduce((s, p) => {
              const h = live.get(p.ticker)
              return s + (h ? p.quantity * (h.price - h.prevClose) : 0)
            }, 0)
            return (
              <li key={a.name} className="flex items-baseline justify-between gap-2">
                <span className="font-sans text-[13px] font-semibold">{a.name}</span>
                <span>
                  {a.totalValue != null && <Private>{money(a.totalValue)}</Private>}{' '}
                  <span className="opacity-80"><Private>{`${moved >= 0 ? '+' : '−'}${money(Math.abs(moved))}`}</Private></span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {!holdings.length && <p className="m-0 text-[13px]">Connect SnapTrade to see your accounts.</p>}
    </Tile>
  )
}
