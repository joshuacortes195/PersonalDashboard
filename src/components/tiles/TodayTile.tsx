import Tile from '../Tile'
import { calendarApp } from '../../lib/apps'
import type { Assignment, CalendarItem } from '../../data/types'
import { useNow } from '../../hooks/useNow'
import EmptyNote from '../EmptyNote'
import { CalendarCheck } from 'lucide-react'

// a dot color per calendar, the same calendar always gets the same color
const COLORS = ['var(--blue)', 'var(--gold)', 'var(--coral)', 'var(--teal)', 'var(--violet)']
function colorFor(name: string | null) {
  let h = 0
  for (const c of name ?? '') h = (h * 31 + c.charCodeAt(0)) >>> 0
  return COLORS[h % COLORS.length]
}

// true when a time falls on today's date where i am
const sameDay = (iso: string, now: number) => new Date(iso).toDateString() === new Date(now).toDateString()

// a short clock time like 1:00
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')

// today's calendar plus any school work due today
export default function TodayTile({ events, assignments }: { events: CalendarItem[]; assignments: Assignment[] }) {
  const now = useNow(60_000)
  const isToday = (iso: string) => sameDay(iso, now)
  const items = [
    ...events.filter(e => isToday(e.start)).map(e => ({ id: e.id, time: e.allDay ? 'All day' : clock(e.start), title: e.title, color: colorFor(e.calendar), sort: e.allDay ? '' : e.start })),
    ...assignments.filter(a => a.dueAt && !a.submitted && isToday(a.dueAt)).map(a => ({ id: a.id, time: 'Due', title: a.title, color: 'var(--violet)', sort: 'z' })),
  ].sort((a, b) => a.sort.localeCompare(b.sort))

  return (
    <Tile cols={2} label="Today" open={calendarApp(now)} aside="icloud · canvas">
      {items.length ? (
        <ul className="relative m-0 flex list-none flex-col p-0">
          {items.map(item => (
            <li key={item.id} className="flex items-center gap-3.5 border-t border-line py-2.5">
              <span className="w-14 font-mono text-xs text-ink-soft">{item.time}</span>
              <span className="size-2 shrink-0 rounded-full" style={{ background: item.color }} />
              <span>{item.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote icon={CalendarCheck}>Nothing on the calendar today.</EmptyNote>
      )}
    </Tile>
  )
}
