import { useState } from 'react'
import Tile from '../Tile'
import { weekRecap } from '../../data/recap'
import type { DashboardData } from '../../data/types'

// +1.2% or -0.4%, or a dash when there's nothing to compare yet
const signed = (n: number | null) => (n == null ? '–' : `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`)

// one number with a small caption under it
function Stat({ value, label, tone }: { value: string; label: string; tone?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="font-mono text-[22px] font-semibold leading-none" style={tone ? { color: tone } : undefined}>{value}</span>
      <span className="text-xs text-ink-soft">{label}</span>
    </div>
  )
}

// the bot and spy since the start as two tiny lines, tap it to open the full chart
function Glance({ curve, onOpen }: { curve: DashboardData['bot']['curve']; onOpen: () => void }) {
  const w = 200
  const h = 36
  // both lines share one scale so the gap between them is real
  const values = curve.flatMap(p => [p.bot, p.spy])
  const lo = Math.min(...values)
  const span = Math.max(...values) - lo || 1
  const path = (key: 'bot' | 'spy') =>
    curve.map((p, i) => `${i ? 'L' : 'M'}${((i / (curve.length - 1)) * w).toFixed(1)},${(h - 3 - ((p[key] - lo) / span) * (h - 6)).toFixed(1)}`).join(' ')
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Paper bot against SPY since the start, open the AI desk for the full chart"
      className="relative flex min-h-11 w-full items-center gap-3 rounded-[10px] border border-line px-3 py-1.5 text-left"
    >
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-9 min-w-0 flex-1" aria-hidden="true">
        <path d={path('spy')} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.25" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <path d={path('bot')} fill="none" stroke="#C9BCFF" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="shrink-0 text-xs text-ink-soft">bot vs SPY ›</span>
    </button>
  )
}

// the week so far in three numbers: jobs, the paper bot against spy, and school work
export default function RecapTile({ data, onOpenDesk }: { data: DashboardData; onOpenDesk?: () => void }) {
  // flip between this week and the one before it
  const [back, setBack] = useState(0)
  const r = weekRecap(data, undefined, back)
  const lead = r.botPct != null && r.spyPct != null ? r.botPct - r.spyPct : null
  const quiet = r.moves === 0 && r.botPct == null && r.schoolDue === 0

  return (
    <Tile
      tone="violet"
      cols={2}
      label={back ? 'Last week' : 'Your week'}
      aside={
        <button type="button" onClick={() => setBack(b => (b ? 0 : 1))} className="-my-3 min-h-11 px-1 text-xs text-ink-soft">
          {back ? 'This week ›' : '‹ Last week'}
        </button>
      }
    >
      {quiet ? (
        <p className="relative m-0 text-[13px] text-ink-soft">{back ? 'Nothing was recorded that week.' : 'Nothing to add up yet. Applications, the paper bot and school work show here as the week fills in.'}</p>
      ) : (
        <>
          <div className="relative grid grid-cols-3 gap-3">
            <Stat value={String(r.applied)} label={r.applied === 1 ? 'application sent' : 'applications sent'} />
            <Stat value={signed(r.botPct)} label="paper bot" tone={r.botPct == null ? undefined : r.botPct >= 0 ? 'var(--up)' : 'var(--down)'} />
            <Stat value={r.schoolDue ? `${r.schoolDone}/${r.schoolDue}` : '–'} label="school work done" />
          </div>
          {/* the one line that says how the week went, details stay in the pages */}
          <p className="relative m-0 text-[13px] leading-relaxed text-ink-soft">
            {r.moves} job {r.moves === 1 ? 'move' : 'moves'}{r.interviews > 0 && `, ${r.interviews} to interview`}
            {lead != null && ` · bot is ${lead >= 0 ? 'ahead of' : 'behind'} SPY by ${Math.abs(lead).toFixed(1)} points (${signed(r.spyPct)})`}.
          </p>
          {/* only once the bot has a couple of days to draw */}
          {!back && onOpenDesk && data.bot.curve.length > 1 && <Glance curve={data.bot.curve} onOpen={onOpenDesk} />}
        </>
      )}
    </Tile>
  )
}
