import { ArrowUpRight, Wallet } from 'lucide-react'
import Tile from '../Tile'
import AppLink from '../AppLink'
import { accountApp, stockApp, type AppTarget } from '../../lib/apps'
import { Private } from '../../lib/privacy'
import { money, signedPct } from '../../lib/format'
import type { Account, Holding } from '../../data/types'
import EmptyNote from '../EmptyNote'

type Row = { ticker: string; quantity: number; marketValue: number | null; costBasis: number | null }

// one table of positions with their value and how much each is up or down since i bought it
// link says where a ticker opens, robinhood's stock page for robinhood positions
function Positions({ rows, link }: { rows: Row[]; link?: (ticker: string) => AppTarget | null }) {
  return (
    <div className="relative overflow-x-auto">
      {/* no fixed minimum width so four columns fit a phone without sideways scrolling */}
      <table className="w-full border-collapse font-mono text-[13px]">
        <thead>
          <tr className="text-left text-ink-soft">
            <th className="py-1.5 font-normal">Ticker</th>
            <th className="py-1.5 font-normal">Shares</th>
            <th className="py-1.5 text-right font-normal">Value</th>
            <th className="py-1.5 text-right font-normal">Total gain</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(h => {
            const gain = h.marketValue != null && h.costBasis ? h.marketValue - h.costBasis : null
            const gainPct = gain != null && h.costBasis ? (gain / h.costBasis) * 100 : null
            return (
              <tr key={h.ticker} className="border-t border-line">
                <td className="py-2">{link ? <AppLink to={link(h.ticker)} label={`Open ${h.ticker}`} className="text-ink no-underline hover:underline">{h.ticker}</AppLink> : h.ticker}</td>
                <td className="py-2">{+h.quantity.toFixed(4)}</td>
                <td className="py-2 text-right">{h.marketValue != null ? <Private>{money(h.marketValue)}</Private> : '—'}</td>
                <td className="py-2 text-right" style={{ color: gain == null ? undefined : gain >= 0 ? 'var(--up)' : 'var(--down)' }}>
                  {gain == null ? '—' : <><Private>{`${gain >= 0 ? '+' : '−'}${money(Math.abs(gain))}`}</Private>{/* percent drops under the amount on the phone */}<span className="block sm:ml-1 sm:inline">{gainPct != null && signedPct(gainPct, 1)}</span></>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// every position, split into robinhood and vanguard, each with its own total and cash
export default function HoldingsTile({ holdings, accounts, cash }: { holdings: Holding[]; accounts: Account[]; cash: number | null }) {
  // live prices by ticker, so an account's rows use the same quotes as everything else
  const live = new Map(holdings.map(h => [h.ticker, h]))
  // an account's positions priced live, biggest first
  const rowsFor = (a: Account): Row[] =>
    a.positions
      .map(p => {
        const h = live.get(p.ticker)
        return { ticker: p.ticker, quantity: p.quantity, marketValue: h ? +(p.quantity * h.price).toFixed(2) : null, costBasis: p.costBasis }
      })
      .sort((x, y) => (y.marketValue ?? 0) - (x.marketValue ?? 0))

  return (
    <Tile cols={2} label="Holdings" aside={accounts.length ? accounts.map(a => a.name.toLowerCase()).join(' · ') : 'robinhood · vanguard'}>
      {!holdings.length ? (
        <EmptyNote icon={Wallet}>No positions yet. Connect SnapTrade to bring in Robinhood and Vanguard.</EmptyNote>
      ) : accounts.length > 1 ? (
        accounts.map(a => (
          <div key={a.name} className="relative flex flex-col gap-1">
            {/* the account's name with its total and cash */}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line pb-1">
              <h3 className="m-0 text-[14px] font-semibold">
                {/* the account name opens that brokerage's app */}
                <AppLink to={accountApp(a.name)} label={`Open ${a.name}`} className="-my-2 inline-flex min-h-11 items-center gap-1 text-ink no-underline hover:underline">
                  {a.name}<ArrowUpRight size={13} className="opacity-60" aria-hidden="true" />
                </AppLink>
              </h3>
              <span className="font-mono text-[13px]">
                {a.totalValue != null && <Private>{money(a.totalValue)}</Private>}
                {a.cash != null && <span className="text-ink-soft"> · cash <Private>{money(a.cash)}</Private></span>}
              </span>
            </div>
            <Positions rows={rowsFor(a)} link={accountApp(a.name) === null || /robinhood/i.test(a.name) ? stockApp : undefined} />
          </div>
        ))
      ) : (
        <>
          <Positions rows={holdings} link={stockApp} />
          {cash != null && <p className="relative m-0 text-[13px] text-ink-soft">Cash <Private>{money(cash)}</Private></p>}
        </>
      )}
    </Tile>
  )
}
