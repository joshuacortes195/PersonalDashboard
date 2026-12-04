import Tile from '../Tile'
import { Private } from '../../lib/privacy'
import { money, signedPct } from '../../lib/format'
import type { Holding } from '../../data/types'

// every position with its value and how much it's up or down since i bought it
export default function HoldingsTile({ holdings, cash }: { holdings: Holding[]; cash: number | null }) {
  return (
    <Tile cols={2} label="Holdings" aside="robinhood · vanguard">
      {holdings.length ? (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse font-mono text-[13px]">
            <thead>
              <tr className="text-left text-ink-soft">
                <th className="py-1.5 font-normal">Ticker</th>
                <th className="py-1.5 font-normal">Shares</th>
                <th className="py-1.5 text-right font-normal">Value</th>
                <th className="py-1.5 text-right font-normal">Total gain</th>
              </tr>
            </thead>
            <tbody>
              {holdings.map(h => {
                const gain = h.marketValue != null && h.costBasis ? h.marketValue - h.costBasis : null
                const gainPct = gain != null && h.costBasis ? (gain / h.costBasis) * 100 : null
                return (
                  <tr key={h.ticker} className="border-t border-line">
                    <td className="py-2">{h.ticker}</td>
                    <td className="py-2">{+h.quantity.toFixed(4)}</td>
                    <td className="py-2 text-right">{h.marketValue != null ? <Private>{money(h.marketValue)}</Private> : '—'}</td>
                    <td className="py-2 text-right" style={{ color: gain == null ? undefined : gain >= 0 ? 'var(--up)' : 'var(--down)' }}>
                      {gain == null ? '—' : <><Private>{`${gain >= 0 ? '+' : '−'}${money(Math.abs(gain))}`}</Private> {gainPct != null && signedPct(gainPct, 1)}</>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="relative m-0 text-ink-soft">No positions yet. Connect SnapTrade to bring in Robinhood and Vanguard.</p>
      )}
      {cash != null && <p className="relative m-0 text-[13px] text-ink-soft">Cash <Private>{money(cash)}</Private></p>}
    </Tile>
  )
}
