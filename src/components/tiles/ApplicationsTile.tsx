import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import CountUp from '../motion/CountUp'
import GrowBar from '../motion/GrowBar'
import { useState } from 'react'
import { cleanGoal, goalFill, loadGoal, saveGoal, MAX_GOAL } from '../../data/goal'
import type { Pipeline } from '../../data/types'

// the big count of applications still in play, with a bar split by stage
// half shares the phone row with the portfolio on the overview
export default function ApplicationsTile({ pipeline, half = false, sentThisWeek, last }: { pipeline: Pipeline; half?: boolean; sentThisWeek?: number; last?: { text: string; warm: boolean } | null }) {
  const active = pipeline.applied + pipeline.oa + pipeline.interview + pipeline.offer
  // the stages that get a slice of the bar, darkest is the earliest stage
  const slices = [
    { n: pipeline.applied, color: 'rgb(233 185 73 / 0.35)' },
    { n: pipeline.oa, color: 'rgb(233 185 73 / 0.7)' },
    { n: pipeline.interview + pipeline.offer, color: '#FFE7A8' },
  ].filter(s => s.n > 0)

  // the weekly goal, only drawn when the page passes this week's count
  const [goal, setGoal] = useState(loadGoal)
  const step = (d: number) => { const g = cleanGoal(Math.min(MAX_GOAL, Math.max(1, goal + d))); setGoal(g); saveGoal(g) }
  const fill = goalFill(sentThisWeek ?? 0, goal)
  const r = 15, circ = 2 * Math.PI * r

  return (
    <Tile tone="gold" half={half} label="Active applications" open={APPS.tracker} className="min-h-[190px] justify-between">
      <CountUp value={active} format={n => String(Math.round(n))} className="text-accent text-[46px] font-bold leading-none md:text-[64px]" />
      <div className="flex h-2 gap-1">
        {slices.map((s, i) => (
          <GrowBar key={i} delay={0.6 + i * 0.15} className="h-2 rounded" style={{ flex: s.n, background: s.color }} />
        ))}
      </div>
      <p className="m-0 text-[13px] text-ink-soft">
        {pipeline.applied} applied · {pipeline.oa} OA · {pipeline.interview} interview{pipeline.offer ? ` · ${pipeline.offer} offer` : ''}
      </p>
      {last && (
        // quiet gap line, goes a bit warmer once a week has passed
        <p className={`m-0 text-[12px] ${last.warm ? 'text-accent' : 'text-ink-soft'}`}>{last.text}</p>
      )}
      {sentThisWeek !== undefined && (
        // ring that fills as the week's applications go out, resets every monday
        <div className="flex items-center gap-3 text-[13px] text-ink-soft">
          <svg width="38" height="38" viewBox="0 0 38 38" role="img" aria-label={`${sentThisWeek} of ${goal} applications this week`}>
            <circle cx="19" cy="19" r={r} fill="none" stroke="rgb(255 255 255 / 0.15)" strokeWidth="4" />
            <circle cx="19" cy="19" r={r} fill="none" stroke="#FFE7A8" strokeWidth="4" strokeLinecap="round"
              strokeDasharray={circ} strokeDashoffset={circ * (1 - fill)} transform="rotate(-90 19 19)"
              style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
          </svg>
          <span className="flex-1">{sentThisWeek} of {goal} sent this week</span>
          <button type="button" aria-label="Lower weekly goal" onClick={() => step(-1)} className="size-11 shrink-0 rounded-full bg-white/10 text-ink">−</button>
          <button type="button" aria-label="Raise weekly goal" onClick={() => step(1)} className="size-11 shrink-0 rounded-full bg-white/10 text-ink">+</button>
        </div>
      )}
    </Tile>
  )
}
