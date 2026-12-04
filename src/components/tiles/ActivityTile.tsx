import Tile from '../Tile'
import CountUp from '../motion/CountUp'
import GrowBar from '../motion/GrowBar'
import type { Activity } from '../../data/types'
import { useNow } from '../../hooks/useNow'

// monday of this week at midnight, where my week starts
function weekStart(now: number) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

// this week's miles from strava, with a bar per day and the latest activities
export default function ActivityTile({ activities, compact = false }: { activities: Activity[]; compact?: boolean }) {
  const start = weekStart(useNow(60_000))
  const week = activities.filter(a => new Date(a.at) >= start)
  const total = week.reduce((s, a) => s + a.miles, 0)

  // miles for each day monday through sunday
  const perDay = Array.from({ length: 7 }, (_, i) =>
    week.filter(a => (new Date(a.at).getDay() + 6) % 7 === i).reduce((s, a) => s + a.miles, 0),
  )
  const most = Math.max(1, ...perDay)

  return (
    <Tile tone="teal" cols={compact ? 1 : 2} label="Miles this week" aside="strava">
      <CountUp value={total} format={n => n.toFixed(1)} className="text-[52px] font-bold leading-none" />
      <div className="flex items-end gap-1.5" aria-hidden="true">
        {perDay.map((m, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <GrowBar axis="y" delay={0.4 + i * 0.05} className="w-full rounded-sm bg-on-teal" style={{ height: `${Math.max(3, (m / most) * 44)}px`, opacity: m ? 1 : 0.25 }} />
            <span className="text-[10px]">{'MTWTFSS'[i]}</span>
          </div>
        ))}
      </div>
      {!compact && <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px]">
        {activities.slice(0, 3).map(a => (
          <li key={a.id} className="flex justify-between gap-2">
            <span className="truncate">{a.name}</span>
            <span className="shrink-0 font-mono">{a.miles.toFixed(1)} mi · {a.minutes} min</span>
          </li>
        ))}
        {!activities.length && <li>Nothing logged in the last 30 days.</li>}
      </ul>}
    </Tile>
  )
}
