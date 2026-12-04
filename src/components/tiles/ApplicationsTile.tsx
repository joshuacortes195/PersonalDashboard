import Tile from '../Tile'
import CountUp from '../motion/CountUp'
import GrowBar from '../motion/GrowBar'
import type { Pipeline } from '../../data/types'

// the big count of applications still in play, with a bar split by stage
export default function ApplicationsTile({ pipeline }: { pipeline: Pipeline }) {
  const active = pipeline.applied + pipeline.oa + pipeline.interview + pipeline.offer
  // the stages that get a slice of the bar, darkest is the earliest stage
  const slices = [
    { n: pipeline.applied, color: 'var(--on-gold)' },
    { n: pipeline.oa, color: '#6B4E0E' },
    { n: pipeline.interview + pipeline.offer, color: '#FFF4D6' },
  ].filter(s => s.n > 0)

  return (
    <Tile tone="gold" label="Active applications" className="min-h-[190px] justify-between">
      <CountUp value={active} format={n => String(Math.round(n))} className="text-[64px] font-bold leading-none" />
      <div className="flex h-2 gap-1">
        {slices.map((s, i) => (
          <GrowBar key={i} delay={0.6 + i * 0.15} className="h-2 rounded" style={{ flex: s.n, background: s.color }} />
        ))}
      </div>
      <p className="m-0 text-[13px]">
        {pipeline.applied} applied · {pipeline.oa} OA · {pipeline.interview} interview{pipeline.offer ? ` · ${pipeline.offer} offer` : ''}
      </p>
    </Tile>
  )
}
