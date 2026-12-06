import { useState } from 'react'
import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import type { BotPerformance, Desk } from '../../data/types'
import EmptyNote from '../EmptyNote'
import { Bot } from 'lucide-react'

// a date like Dec 4
const short = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString([], { month: 'short', day: 'numeric' })

// the bot's 20 stocks for the week, where my own stocks rank, and the model behind it
export default function BotTile({ desk, bot }: { desk: Desk; bot: BotPerformance }) {
  const [open, setOpen] = useState<string | null>(null)
  const held = desk.picks.filter(p => p.status === 'new' || p.status === 'kept')
  const sold = desk.picks.filter(p => p.status === 'sold')
  const skipped = desk.picks.filter(p => p.status === 'skipped_earnings')
  const chosen = held.find(p => p.ticker === open) ?? null

  return (
    <Tile cols={2} label="This week's picks" open={APPS.alpaca} aside={desk.week ? `rebalanced ${short(desk.week)}` : 'first trade on a friday night'}>
      {held.length ? (
        <>
          {/* one chip per stock, tap one to see why the model likes it */}
          <ul className="relative m-0 grid list-none grid-cols-4 gap-1.5 p-0 sm:grid-cols-5">
            {held.map(p => (
              <li key={p.ticker}>
                <button
                  type="button"
                  onClick={() => setOpen(o => (o === p.ticker ? null : p.ticker))}
                  aria-pressed={open === p.ticker}
                  className={`flex min-h-11 w-full flex-col items-start rounded-[10px] border px-2 py-1 text-left font-mono text-[12px] transition-colors ${open === p.ticker ? 'border-ink bg-card-2' : 'border-line'}`}
                >
                  <span className="text-[13px] font-semibold">{p.ticker}</span>
                  <span className="text-ink-soft">#{p.rank}{p.status === 'new' ? ' · new' : ''}</span>
                </button>
              </li>
            ))}
          </ul>
          {chosen && (
            <p className="relative m-0 text-[13px] leading-relaxed">
              <span className="font-semibold">{chosen.ticker}</span>{chosen.sector ? ` (${chosen.sector})` : ''}:{' '}
              {chosen.reasons.length ? chosen.reasons.join(', ') : 'kept from last week, still near the top'}.
            </p>
          )}
          {(sold.length > 0 || skipped.length > 0) && (
            <p className="relative m-0 text-[13px] text-ink-soft">
              {sold.length > 0 && `Sold ${sold.map(p => p.ticker).join(', ')}. `}
              {skipped.length > 0 && `Skipped for earnings next week: ${skipped.map(p => p.ticker).join(', ')}.`}
            </p>
          )}
        </>
      ) : (
        <EmptyNote icon={Bot}>No picks yet. The bot buys the top 20 on the first Friday night after it runs.</EmptyNote>
      )}

      {/* where each stock i own or watch ranks out of the whole s&p 500 */}
      {desk.myRanks.length > 0 && (
        <div className="relative border-t border-line pt-3">
          <div className="mb-1.5 text-[13px] text-ink-soft">Your stocks this week{desk.asOf ? `, as of ${short(desk.asOf)}` : ''}</div>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[13px]">
            {desk.myRanks.map(r => (
              <li key={r.ticker} className="flex items-center gap-3">
                <span className="w-14" title={r.inUniverse ? undefined : 'Not in the S&P 500, ranked for reference only'}>{r.ticker}{r.inUniverse ? '' : '*'}</span>
                <span className="w-20 text-ink-soft">#{r.rank} of {r.total}</span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-card-2" aria-hidden="true">
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.round(r.percentile * 100)}%`, background: r.percentile >= 0.8 ? 'var(--up)' : r.percentile <= 0.2 ? 'var(--down)' : 'var(--ink-soft)' }} />
                </span>
                <span className="w-16 text-right">top {Math.max(1, Math.round((1 - r.percentile) * 100 + 0.5))}%</span>
              </li>
            ))}
          </ul>
          {desk.myRanks.some(r => !r.inUniverse) && <p className="m-0 mt-1.5 text-xs text-ink-soft">* not in the S&P 500, so the bot never buys it, ranked for reference only</p>}
        </div>
      )}

      <div className="relative flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3 text-[13px] text-ink-soft">
        {desk.model ? (
          <span>
            Model learned through {desk.model.trainedThrough ? short(desk.model.trainedThrough) : 'n/a'}
            {desk.model.learnedAt && <> · last relearned {short(desk.model.learnedAt)}</>}
            {desk.model.checkedAt && <> · weekly check {short(desk.model.checkedAt)}, {desk.model.promoted ? 'swapped in' : 'kept the old one'}</>}
          </span>
        ) : (
          <span>Model relearns as soon as each week's result is in, with a full check every Saturday</span>
        )}
        {bot.recentOrders[0] && <span>Last order {short(bot.recentOrders[0].at)} · {bot.recentOrders[0].side} {bot.recentOrders[0].ticker} · {bot.recentOrders[0].status}</span>}
      </div>
    </Tile>
  )
}
