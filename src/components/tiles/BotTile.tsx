import Tile from '../Tile'
import { Private } from '../../lib/privacy'
import { money, signedPct } from '../../lib/format'
import type { BotPerformance, Signal } from '../../data/types'

// every signal from tonight in a table, plus the bot's account and last orders
export default function BotTile({ signals, bot }: { signals: Signal[]; bot: BotPerformance }) {
  return (
    <Tile cols={2} label="Tonight's signals" aside={bot.since ? `bot since ${new Date(bot.since).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : 'alpaca paper'}>
      {signals.length ? (
        <table className="relative w-full border-collapse font-mono text-[13px]">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="py-1.5 font-normal">Ticker</th>
              <th className="py-1.5 font-normal">P(up)</th>
              <th className="py-1.5 font-normal">Mood</th>
              <th className="py-1.5 text-right font-normal">Call</th>
            </tr>
          </thead>
          <tbody>
            {signals.map(s => (
              <tr key={s.ticker} className="border-t border-line">
                <td className="py-2">{s.ticker}</td>
                <td className="py-2">{s.probUp.toFixed(2)}</td>
                <td className="py-2">{s.sentiment == null ? '—' : s.sentiment.toFixed(2)}</td>
                <td className="py-2 text-right" style={{ color: s.action === 'buy' ? 'var(--up)' : s.action === 'sell' ? 'var(--down)' : 'var(--ink-soft)' }}>{s.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="relative m-0 text-ink-soft">No signals yet.</p>
      )}
      <div className="relative flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3 text-[13px]">
        <span>Paper account {bot.equity != null ? <Private>{money(bot.equity)}</Private> : '—'}</span>
        {bot.botPct != null && <span>Bot {signedPct(bot.botPct, 1)}</span>}
        {bot.spyPct != null && <span className="text-ink-soft">SPY {signedPct(bot.spyPct, 1)}</span>}
      </div>
      {bot.recentOrders.length > 0 && (
        <ul className="relative m-0 flex list-none flex-col gap-1 p-0 text-[13px] text-ink-soft">
          {bot.recentOrders.slice(0, 3).map(o => (
            <li key={o.id}>{new Date(o.at).toLocaleDateString([], { month: 'short', day: 'numeric' })} · {o.side} {o.ticker} · {o.status}</li>
          ))}
        </ul>
      )}
    </Tile>
  )
}
