import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import CountUp from '../motion/CountUp'
import GrowBar from '../motion/GrowBar'
import type { Pipeline } from '../../data/types'

// the big count of applications still in play, with a bar split by stage
// half shares the phone row with the portfolio on the overview
export default function ApplicationsTile({ pipeline, half = false }: { pipeline: Pipeline; half?: boolean }) {
  const active = pipeline.applied + pipeline.oa + pipeline.interview + pipeline.offer
  // the stages that get a slice of the bar, darkest is the earliest stage
  const slices = [
    { n: pipeline.applied, color: 'rgb(233 185 73 / 0.35)' },
    { n: pipeline.oa, color: 'rgb(233 185 73 / 0.7)' },
    { n: pipeline.interview + pipeline.offer, color: '#FFE7A8' },
  ].filter(s => s.n > 0)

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
    </Tile>
  )
}
