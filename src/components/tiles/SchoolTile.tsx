import Tile from '../Tile'
import AppLink from '../AppLink'
import { canvasApp, canvasHome } from '../../lib/apps'
import type { Assignment } from '../../data/types'
import { overdueWork } from '../../data/build'
import { useNow } from '../../hooks/useNow'
import EmptyNote from '../EmptyNote'
import { CalendarCheck, AlarmClockOff } from 'lucide-react'

// everything due in the next two weeks, grouped by day
export default function SchoolTile({ assignments }: { assignments: Assignment[] }) {
  const now = useNow(60_000)
  const soon = now + 14 * 86400_000
  // late work gets its own quiet list below, so the main list skips it
  const late = overdueWork(assignments, now)
  const lateIds = new Set(late.map(a => a.id))
  const due = assignments.filter(a => a.dueAt && !lateIds.has(a.id) && new Date(a.dueAt).getTime() < soon && new Date(a.dueAt).getTime() > now - 86400_000)

  // one heading per day
  const days = new Map<string, Assignment[]>()
  for (const a of due) {
    const key = new Date(a.dueAt!).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })
    days.set(key, [...(days.get(key) ?? []), a])
  }

  return (
    <Tile cols={2} rows={2} label="Coming up" open={canvasHome(assignments.map(a => a.url))} aside="canvas">
      {days.size || late.length ? (
        <div className="relative flex flex-col gap-4">
          {/* late and not handed in, a tap opens the list */}
          {late.length > 0 && (
            <details className="rounded-[12px] bg-glass px-3 py-2.5 text-[13px] text-ink-soft">
              <summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
                <AlarmClockOff size={15} aria-hidden className="shrink-0 opacity-70" />
                <span>{late.length} past due, not handed in</span>
              </summary>
              <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
                {late.map(a => (
                  <li key={a.id}>
                    <AppLink to={canvasApp(a.url)} className="flex items-center gap-3 text-ink no-underline">
                      <span className="min-w-0 flex-1">{a.title}</span>
                      <span className="shrink-0 text-xs text-ink-soft">{a.course}</span>
                    </AppLink>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {[...days.entries()].map(([day, list]) => (
            <section key={day}>
              <h3 className="m-0 mb-1.5 font-mono text-xs font-normal text-ink-soft">{day}</h3>
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {list.map(a => (
                  <li key={a.id}>
                    {/* opens the assignment in the canvas app, only a link when there is an address */}
                    <AppLink to={canvasApp(a.url)} className={`flex items-center gap-3 rounded-[12px] bg-glass px-3 py-2.5 no-underline ${a.submitted ? 'text-ink-soft line-through' : 'text-ink'}`}>
                      <span className="min-w-0 flex-1">{a.title}</span>
                      <span className="shrink-0 text-xs text-ink-soft">{a.course}</span>
                    </AppLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <EmptyNote icon={CalendarCheck}>Nothing due in the next two weeks.</EmptyNote>
      )}
    </Tile>
  )
}
