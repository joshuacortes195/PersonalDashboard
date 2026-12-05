import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { Assignment, Deadline } from '../data/types'

// one thing on the calendar, school work or a job deadline
type Item = { id: string; name: string; course: string | null; dueAt: string; done: boolean; kind: 'school' | 'job' }

// a color per course like canvas gives each class, the same course always gets the same one
const COURSE_COLORS = ['#4A8DFF', '#E9B949', '#FF6B5A', '#2DD4BF', '#7C5CFF', '#F472B6', '#A3E635', '#FB923C']
function courseColor(course: string | null) {
  if (!course) return '#9AA6BA'
  let h = 0
  for (const c of course) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return COURSE_COLORS[h % COURSE_COLORS.length]
}

// the date part in my own time zone, so items land on the day they're due here
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// every day square for a month, starting on the sunday before the 1st, always six weeks like canvas
function monthDays(year: number, month: number) {
  const first = new Date(year, month, 1)
  const start = new Date(year, month, 1 - first.getDay())
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
}

type Props = { assignments: Assignment[]; deadlines: Deadline[]; onClose: () => void }

// a full screen month calendar laid out like canvas, opened from the due tile
export default function DueCalendar({ assignments, deadlines, onClose }: Props) {
  const today = new Date()
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() })
  const [picked, setPicked] = useState(dayKey(today))

  // school work (done ones too, greyed out) plus job deadlines, grouped by day
  const byDay = useMemo(() => {
    const items: Item[] = [
      ...assignments.filter(a => a.dueAt).map(a => ({ id: a.id, name: a.title, course: a.course, dueAt: a.dueAt as string, done: a.submitted, kind: 'school' as const })),
      ...deadlines.filter(d => d.kind === 'job').map(d => ({ id: `job:${d.dueAt}:${d.name}`, name: `${d.title}: ${d.name}`, course: null, dueAt: d.dueAt, done: false, kind: 'job' as const })),
    ]
    const map = new Map<string, Item[]>()
    for (const item of items.sort((a, b) => a.dueAt.localeCompare(b.dueAt))) {
      const key = dayKey(new Date(item.dueAt))
      map.set(key, [...(map.get(key) ?? []), item])
    }
    return map
  }, [assignments, deadlines])

  // closes on escape and stops the page behind from scrolling while it's open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // steps the month back or forward
  const shift = (by: number) => setMonth(({ y, m }) => ({ y: m + by < 0 ? y - 1 : m + by > 11 ? y + 1 : y, m: (m + by + 12) % 12 }))
  const days = monthDays(month.y, month.m)
  const pickedItems = byDay.get(picked) ?? []
  const pickedDate = days.find(d => dayKey(d) === picked) ?? today
  const title = new Date(month.y, month.m, 1).toLocaleDateString([], { month: 'long', year: 'numeric' })

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Due dates calendar"
      data-lenis-prevent
      className="fixed inset-0 z-50 overflow-y-auto bg-paper px-3 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] text-ink md:px-8"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        {/* month name, arrows and today, the same controls canvas has across the top */}
        <header className="flex items-center gap-2">
          <h2 className="m-0 flex-1 text-xl font-bold">{title}</h2>
          <button type="button" onClick={() => { setMonth({ y: today.getFullYear(), m: today.getMonth() }); setPicked(dayKey(today)) }} className="min-h-11 rounded-[10px] border border-line px-3 text-sm">
            Today
          </button>
          <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="flex size-11 items-center justify-center rounded-[10px] border border-line">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next month" onClick={() => shift(1)} className="flex size-11 items-center justify-center rounded-[10px] border border-line">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Close calendar" onClick={onClose} className="flex size-11 items-center justify-center rounded-[10px] bg-mute">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* the month grid, weekday names on top and a box per day */}
        <div className="overflow-hidden rounded-[14px] border border-line">
          <div className="grid grid-cols-7 border-b border-line bg-mute">
            {WEEKDAYS.map(d => (
              <div key={d} className="py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map(d => {
              const key = dayKey(d)
              const items = byDay.get(key) ?? []
              const inMonth = d.getMonth() === month.m
              const isToday = key === dayKey(today)
              const isPicked = key === picked
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPicked(key)}
                  aria-label={`${d.toDateString()}, ${items.length} due`}
                  className={`flex min-h-[64px] flex-col items-stretch gap-1 border-b border-r border-line p-1 text-left md:min-h-[96px] md:p-1.5 ${isPicked ? 'bg-white/[0.06]' : ''} ${inMonth ? '' : 'opacity-40'}`}
                >
                  <span className={`flex size-6 items-center justify-center self-end rounded-full text-xs ${isToday ? 'bg-coral font-bold text-on-coral' : 'text-ink-soft'}`}>{d.getDate()}</span>
                  {/* phones get colored dots, wider screens get the canvas style labels */}
                  <span className="flex flex-wrap gap-0.5 md:hidden">
                    {items.slice(0, 4).map(i => (
                      <span key={i.id} className="size-1.5 rounded-full" style={{ background: courseColor(i.course), opacity: i.done ? 0.4 : 1 }} />
                    ))}
                  </span>
                  <span className="hidden flex-col gap-0.5 md:flex">
                    {items.slice(0, 2).map(i => (
                      <span key={i.id} className={`truncate rounded-[4px] border-l-[3px] bg-white/[0.04] px-1 py-0.5 text-[11px] leading-tight ${i.done ? 'line-through opacity-50' : ''}`} style={{ borderColor: courseColor(i.course) }}>
                        {i.name}
                      </span>
                    ))}
                    {items.length > 2 && <span className="px-1 text-[11px] text-ink-soft">+{items.length - 2} more</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* everything due on the day i tapped, like canvas's agenda list */}
        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-sm font-semibold text-ink-soft">
            {pickedDate.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </h3>
          {pickedItems.length ? (
            pickedItems.map(i => (
              <div key={i.id} className={`flex items-start gap-3 rounded-[12px] border-l-4 bg-card px-3.5 py-3 ${i.done ? 'opacity-50' : ''}`} style={{ borderColor: courseColor(i.course) }}>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={`font-semibold ${i.done ? 'line-through' : ''}`}>{i.name}</span>
                  <span className="text-[13px] text-ink-soft">{[i.course ?? (i.kind === 'job' ? 'Job hunt' : null), `Due ${time(i.dueAt)}`, i.done ? 'Submitted' : null].filter(Boolean).join(' · ')}</span>
                </div>
              </div>
            ))
          ) : (
            <p className="m-0 text-sm text-ink-soft">Nothing due this day.</p>
          )}
        </section>
      </div>
    </div>,
    document.body,
  )
}
