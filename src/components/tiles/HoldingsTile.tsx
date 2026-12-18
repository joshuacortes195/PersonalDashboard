import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, ExternalLink, Wallet, X } from 'lucide-react'
import Tile from '../Tile'
import AppLink from '../AppLink'
import { accountApp, stockApp, type AppTarget } from '../../lib/apps'
import { Private } from '../../lib/privacy'
import { money, signedPct } from '../../lib/format'
import type { Account, Holding } from '../../data/types'
import EmptyNote from '../EmptyNote'
import Sparkline from '../motion/Sparkline'
import { stockDetail } from '../../data/stockDetail'
import { FocusStage } from '../../ui'
import { gsap, useGSAP, reducedMotion, EASE } from '../../lib/motion'

type Row = { ticker: string; quantity: number; marketValue: number | null; costBasis: number | null }

const upDown = (n: number | null) => (n == null ? undefined : n >= 0 ? 'var(--up)' : 'var(--down)')

// the small sheet for one stock: its price line, what i paid and my gain, with a link to the stock page
function StockSheet({ row, closes, price, link, onClose }: { row: Row; closes: number[] | undefined; price: number | null; link?: AppTarget | null; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

  // slides in when it opens
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from(panel.current, { y: 40, opacity: 0, duration: 0.4, ease: EASE })
  })

  // escape closes it, and the page behind stops scrolling while it's open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = before
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const d = stockDetail(closes, price, row.quantity, row.costBasis)
  const color = upDown(d.rangePct) ?? 'var(--blue-soft)'

  // drawn straight into the page body so no tile can sit on top of it
  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${row.ticker} price`}>
      {/* dims and blurs the page behind the sheet, the sheet itself stays sharp */}
      <FocusStage target={null} active />
      {/* the dimmed page behind, tapping it closes the sheet */}
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-transparent" />
      <div
        ref={panel}
        className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-[rgb(10_13_22/0.95)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[14vh] md:w-[520px] md:-translate-x-1/2 md:rounded-[24px] md:border-b"
      >
        {/* ticker with the close button */}
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <p className="eyebrow m-0">{row.ticker} · {+row.quantity.toFixed(4)} shares</p>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {/* price, the line, and the numbers under it, with room for the home bar at the bottom */}
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:pb-6">
          <div className="flex items-baseline justify-between gap-3 font-mono">
            <span className="text-[28px] font-bold leading-none">{price != null ? money(price) : '—'}</span>
            {d.rangePct != null && <span className="text-[13px]" style={{ color }}>{signedPct(d.rangePct, 1)} over {d.line!.length} sessions</span>}
          </div>
          {d.line ? (
            <Sparkline values={d.line} color={color} className="mt-3 h-[120px] w-full" />
          ) : (
            <p className="m-0 mt-3 text-[13px] text-ink-soft">Not enough price history yet.</p>
          )}
          <dl className="m-0 mt-3 grid grid-cols-3 gap-2 font-mono text-[13px]">
            <div><dt className="font-sans text-[11px] text-ink-soft">Avg cost</dt><dd className="m-0"><Private>{d.avgCost != null ? money(d.avgCost) : '—'}</Private></dd></div>
            <div><dt className="font-sans text-[11px] text-ink-soft">Value</dt><dd className="m-0"><Private>{row.marketValue != null ? money(row.marketValue) : '—'}</Private></dd></div>
            <div>
              <dt className="font-sans text-[11px] text-ink-soft">Gain</dt>
              <dd className="m-0" style={{ color: upDown(d.gain) }}>
                {d.gain == null ? '—' : <><Private>{`${d.gain >= 0 ? '+' : '−'}${money(Math.abs(d.gain))}`}</Private>{d.gainPct != null && <span className="block">{signedPct(d.gainPct, 1)}</span>}</>}
              </dd>
            </div>
          </dl>
          {link && (
            <AppLink to={link} label={`Open ${row.ticker}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[14px] text-blue-soft no-underline hover:underline">
              Open {row.ticker} <ExternalLink size={14} aria-hidden="true" />
            </AppLink>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

// one table of positions with their value and how much each is up or down since i bought it
// link says where a ticker opens, robinhood's stock page for robinhood positions
function Positions({ rows, link, history, prices }: { rows: Row[]; link?: (ticker: string) => AppTarget | null; history: Record<string, number[]>; prices: Map<string, number> }) {
  const [open, setOpen] = useState<Row | null>(null)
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
                <td className="py-2">
                  {/* a tap on the ticker opens its price sheet, the stock link lives inside it */}
                  <button type="button" onClick={() => setOpen(h)} aria-label={`${h.ticker} price chart`} className="-my-2 min-h-11 min-w-11 cursor-pointer border-0 bg-transparent p-0 pr-3 font-[inherit] text-ink underline decoration-white/25 underline-offset-4 hover:decoration-current">{h.ticker}</button>
                </td>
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
      {open && <StockSheet row={open} closes={history[open.ticker]} price={prices.get(open.ticker) ?? null} link={link?.(open.ticker)} onClose={() => setOpen(null)} />}
    </div>
  )
}

// every position, split into robinhood and vanguard, each with its own total and cash
export default function HoldingsTile({ holdings, accounts, cash, history }: { holdings: Holding[]; accounts: Account[]; cash: number | null; history: Record<string, number[]> }) {
  // live prices by ticker, so an account's rows use the same quotes as everything else
  const live = new Map(holdings.map(h => [h.ticker, h]))
  // latest price by ticker for the sheet
  const prices = new Map(holdings.map(h => [h.ticker, h.price]))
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
            <Positions rows={rowsFor(a)} link={accountApp(a.name) === null || /robinhood/i.test(a.name) ? stockApp : undefined} history={history} prices={prices} />
          </div>
        ))
      ) : (
        <>
          <Positions rows={holdings} link={stockApp} history={history} prices={prices} />
          {cash != null && <p className="relative m-0 text-[13px] text-ink-soft">Cash <Private>{money(cash)}</Private></p>}
        </>
      )}
    </Tile>
  )
}
