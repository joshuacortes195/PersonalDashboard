import Tile from '../Tile'
import type { CalendarItem } from '../../data/types'

// a dot color for each kind of thing on the calendar
const dot: Record<CalendarItem['kind'], string> = {
  class: 'var(--blue)',
  work: 'var(--gold)',
  gym: 'var(--coral)',
  due: 'var(--violet)',
  other: 'var(--ink-soft)',
}

// today's schedule as a short list
export default function TodayTile({ items }: { items: CalendarItem[] }) {
  return (
    <Tile cols={2} label="Today" aside="google calendar">
      <ul className="relative m-0 flex list-none flex-col p-0">
        {items.map(item => (
          <li key={item.id} className="flex items-center gap-3.5 border-t border-line py-2.5">
            <span className="w-12 font-mono text-xs text-ink-soft">{item.time}</span>
            <span className="size-2 rounded-full" style={{ background: dot[item.kind] }} />
            <span>{item.title}</span>
          </li>
        ))}
      </ul>
    </Tile>
  )
}
