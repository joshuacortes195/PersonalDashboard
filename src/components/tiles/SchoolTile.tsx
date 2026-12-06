import Tile from '../Tile'
import AppLink from '../AppLink'
import { canvasApp, canvasHome } from '../../lib/apps'
import type { Assignment } from '../../data/types'
import { useNow } from '../../hooks/useNow'
import EmptyNote from '../EmptyNote'
import { CalendarCheck } from 'lucide-react'

// everything due in the next two weeks, grouped by day
export default function SchoolTile({ assignments }: { assignments: Assignment[] }) {
  const now = useNow(60_000)
  const soon = now + 14 * 86400_000
  const due = assignments.filter(a => a.dueAt && new Date(a.dueAt).getTime() < soon && new Date(a.dueAt).getTime() > now - 86400_000)

  // one heading per day
  const days = new Map<string, Assignment[]>()
  for (const a of due) {
    const key = new Date(a.dueAt!).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })
    days.set(key, [...(days.get(key) ?? []), a])
  }

  return (
    <Tile cols={2} rows={2} label="Coming up" open={canvasHome(assignments.map(a => a.url))} aside="canvas">
      {days.size ? (
        <div className="relative flex flex-col gap-4">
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
