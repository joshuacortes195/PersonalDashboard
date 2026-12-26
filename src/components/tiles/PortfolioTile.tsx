import { ArrowUpRight } from 'lucide-react'
import Tile from '../Tile'
import AppLink from '../AppLink'
import { accountApp } from '../../lib/apps'
import CountUp from '../motion/CountUp'
import Sparkline from '../motion/Sparkline'
import { marketClosedNote } from '../../lib/market-closed'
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
  // the sparkline stays at the last 30 days even though history keeps 60
  const days = Math.min(len, 30)
  return Array.from({ length: days }, (_, i) =>
    holdings.reduce((sum, h) => sum + h.quantity * history[h.ticker][history[h.ticker].length - days + i], 0),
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
  // a quiet line on weekends and holidays so a flat day doesn't look broken
  const closed = marketClosedNote()

  return (
    <Tile tone="blue" half={half} label="Portfolio today" open={accounts.length === 1 ? accountApp(accounts[0].name) : null} aside={totalValue != null ? <Private>{money(totalValue)}</Private> : undefined}>
      <CountUp value={pct} format={n => signedPct(n, 1)} className="text-accent text-[34px] font-bold leading-none md:text-[52px]" />
      <p className="m-0 text-[13px]">
        <Private>{`${now - before >= 0 ? '+' : '−'}${money(Math.abs(now - before))}`}</Private> today
      </p>
      {closed && <p className="m-0 text-xs text-ink-soft">{closed}</p>}
      {line && <Sparkline values={line} color="var(--blue-soft)" delay={0.7} className="h-[60px] w-full" />}
      {accounts.length > 1 && (
        <ul className="m-0 flex list-none flex-col p-0 font-mono text-[12px]">
          {accounts.map(a => {
            // what this account's positions did today
            const moved = a.positions.reduce((s, p) => {
              const h = live.get(p.ticker)
              return s + (h ? p.quantity * (h.price - h.prevClose) : 0)
            }, 0)
            return (
              <li key={a.name}>
                {/* tapping an account opens that brokerage's app */}
                <AppLink to={accountApp(a.name)} label={`Open ${a.name}`} className="-mx-2 flex min-h-11 items-center justify-between gap-2 rounded-[10px] px-2 text-ink no-underline transition-colors hover:bg-white/[0.06] active:bg-white/[0.08]">
                  <span className="flex items-center gap-1 font-sans text-[13px] font-semibold">{a.name}<ArrowUpRight size={12} className="opacity-60" aria-hidden="true" /></span>
                  <span>
                    {a.totalValue != null && <Private>{money(a.totalValue)}</Private>}{' '}
                    <span className="opacity-80"><Private>{`${moved >= 0 ? '+' : '−'}${money(Math.abs(moved))}`}</Private></span>
                  </span>
                </AppLink>
              </li>
            )
          })}
        </ul>
      )}
      {!holdings.length && <p className="m-0 text-[13px]">Connect SnapTrade to see your accounts.</p>}
    </Tile>
  )
}
