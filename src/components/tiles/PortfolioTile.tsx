import Tile from '../Tile'
import CountUp from '../motion/CountUp'
import Sparkline from '../motion/Sparkline'
import { signedPct } from '../../lib/format'
import type { Holding } from '../../data/types'

// sample shape for the day's line until real intraday prices come in
const DAY_LINE = [60, 55, 58, 44, 46, 34, 38, 24, 28, 14, 18].map(v => 70 - v)

// how the whole portfolio is doing today, averaged across what i hold
export default function PortfolioTile({ holdings }: { holdings: Holding[] }) {
  const pct = holdings.length
    ? holdings.reduce((sum, h) => sum + ((h.price - h.prevClose) / h.prevClose) * 100, 0) / holdings.length
    : 0

  return (
    <Tile tone="blue" label="Portfolio today">
      <CountUp value={pct} format={n => signedPct(n, 1)} className="text-[52px] font-bold leading-none" />
      <Sparkline values={DAY_LINE} color="var(--on-blue)" delay={0.7} className="h-[70px] w-full" />
    </Tile>
  )
}
