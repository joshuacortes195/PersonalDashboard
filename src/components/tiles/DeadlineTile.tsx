import Tile from '../Tile'
import { useNow } from '../../hooks/useNow'
import { countdown } from '../../lib/format'
import type { Deadline } from '../../data/types'

// a big live countdown to whatever is due next, plus the two after it
export default function DeadlineTile({ deadlines }: { deadlines: Deadline[] }) {
  const now = useNow()
  const upcoming = deadlines.filter(d => new Date(d.dueAt).getTime() > now)
  const [next, ...rest] = upcoming

  if (!next) {
    return (
      <Tile tone="coral" label="Next deadline" className="min-h-[170px] justify-between">
        <div className="text-[28px] font-bold leading-tight">All clear</div>
        <p className="m-0 text-[13px]">Nothing due soon.</p>
      </Tile>
    )
  }

  return (
    <Tile tone="coral" label={next.title} className="min-h-[170px] justify-between">
      <div className="font-mono text-[34px] font-bold leading-tight tabular-nums">{countdown((new Date(next.dueAt).getTime() - now) / 1000)}</div>
      <p className="m-0 text-[13px]">{next.detail}</p>
      {rest.slice(0, 2).map(d => (
        <p key={d.dueAt + d.detail} className="m-0 text-xs opacity-80">
          {new Date(d.dueAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · {d.detail}
        </p>
      ))}
    </Tile>
  )
}
