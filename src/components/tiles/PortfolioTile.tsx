import Tile from '../Tile'
import CountUp from '../motion/CountUp'
import Sparkline from '../motion/Sparkline'
import { Private } from '../../lib/privacy'
import { money, signedPct } from '../../lib/format'
import type { Holding } from '../../data/types'

type Props = {
  holdings: Holding[]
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
export default function PortfolioTile({ holdings, totalValue, history, half = false }: Props) {
  const now = holdings.reduce((s, h) => s + h.quantity * h.price, 0)
  const before = holdings.reduce((s, h) => s + h.quantity * h.prevClose, 0)
  const pct = before ? ((now - before) / before) * 100 : 0
  const line = valueLine(holdings, history)

  return (
    <Tile tone="blue" half={half} label="Portfolio today" aside={totalValue != null ? <Private>{money(totalValue)}</Private> : undefined}>
      <CountUp value={pct} format={n => signedPct(n, 1)} className="text-[34px] font-bold leading-none md:text-[52px]" />
      <p className="m-0 text-[13px]">
        <Private>{`${now - before >= 0 ? '+' : '−'}${money(Math.abs(now - before))}`}</Private> today
      </p>
      {line && <Sparkline values={line} color="var(--on-blue)" delay={0.7} className="h-[60px] w-full" />}
      {!holdings.length && <p className="m-0 text-[13px]">Connect SnapTrade to see your accounts.</p>}
    </Tile>
  )
}
