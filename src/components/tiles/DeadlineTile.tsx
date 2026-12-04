import Tile from '../Tile'
import { useNow } from '../../hooks/useNow'
import { countdown } from '../../lib/format'
import type { Deadline } from '../../data/types'

// a big live countdown to whatever is due next
export default function DeadlineTile({ deadline }: { deadline: Deadline }) {
  const now = useNow()
  const left = (new Date(deadline.dueAt).getTime() - now) / 1000

  return (
    <Tile tone="coral" label={deadline.title} className="min-h-[170px] justify-between">
      <div className="font-mono text-[34px] font-bold leading-tight tabular-nums">{countdown(left)}</div>
      <p className="m-0 text-[13px]">{deadline.detail}</p>
    </Tile>
  )
}
