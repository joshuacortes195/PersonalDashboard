import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import Tile from '../Tile'
import { APPS, canvasHome } from '../../lib/apps'
import DueCalendar from '../DueCalendar'
import { useNow } from '../../hooks/useNow'
import type { Assignment, Deadline } from '../../data/types'

// a due date like "Sun, Dec 6 · 11:59 PM"
const dueDate = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
}

// whatever is due next with its date, plus the two after it. tapping it opens the full calendar
export default function DeadlineTile({ deadlines, assignments }: { deadlines: Deadline[]; assignments: Assignment[] }) {
  const now = useNow(60_000)
  const [calendar, setCalendar] = useState(false)
  const upcoming = deadlines.filter(d => new Date(d.dueAt).getTime() > now)
  const [next, ...rest] = upcoming

  return (
    <Tile tone="coral" label="Next due" open={next?.kind === 'job' ? APPS.tracker : canvasHome(assignments.map(a => a.url))} aside={<CalendarDays size={16} aria-hidden="true" />} className="min-h-[170px]">
      {/* the whole tile is the button that opens the calendar */}
      <button type="button" onClick={() => setCalendar(true)} className="relative flex flex-1 flex-col items-start gap-1.5 text-left" aria-label="Open the due dates calendar">
        {next ? (
          <>
            <span className="text-[22px] font-bold leading-tight">{next.name}</span>
            <span className="text-accent font-mono text-[15px] font-semibold">{dueDate(next.dueAt)}</span>
            <span className="text-[13px] opacity-80">{next.kind === 'school' ? next.course : next.title}</span>
            {rest.slice(0, 2).map(d => (
              <span key={d.dueAt + d.detail} className="text-xs opacity-80">
                {dueDate(d.dueAt)} · {d.name}
              </span>
            ))}
          </>
        ) : (
          <>
            <span className="text-[28px] font-bold leading-tight">All clear</span>
            <span className="text-[13px]">Nothing due soon.</span>
          </>
        )}
        <span className="text-accent mt-auto pt-1 text-xs font-semibold underline underline-offset-4">Open calendar</span>
      </button>
      {calendar && <DueCalendar assignments={assignments} deadlines={deadlines} onClose={() => setCalendar(false)} />}
    </Tile>
  )
}
