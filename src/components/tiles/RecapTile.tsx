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

// the week so far in three numbers: jobs, the paper bot against spy, and school work
export default function RecapTile({ data }: { data: DashboardData }) {
  const r = weekRecap(data)
  const lead = r.botPct != null && r.spyPct != null ? r.botPct - r.spyPct : null
  const quiet = r.moves === 0 && r.botPct == null && r.schoolDue === 0

  return (
    <Tile tone="violet" cols={2} label="Your week" aside="since Monday">
      {quiet ? (
        <p className="relative m-0 text-[13px] text-ink-soft">Nothing to add up yet. Applications, the paper bot and school work show here as the week fills in.</p>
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
        </>
      )}
    </Tile>
  )
}
