import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import { useNow } from '../../hooks/useNow'
import type { Deadline, Posting } from '../../data/types'

// "in 2 days", "in 5 hours" or "soon", for how far off the interview is
function countdown(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now
  const hours = Math.floor(ms / 3_600_000)
  if (hours >= 48) return `in ${Math.floor(hours / 24)} days`
  if (hours >= 24) return 'tomorrow'
  if (hours >= 1) return `in ${hours} ${hours === 1 ? 'hour' : 'hours'}`
  return 'soon'
}

// a date like "Tue, Dec 8 · 2:00 PM"
const when = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
}

// the next booked interview: company, role, date, countdown, and links to the posting and the resume used
export default function InterviewTile({ deadlines, postings }: { deadlines: Deadline[]; postings: Posting[] }) {
  const now = useNow(60_000)
  const next = deadlines.find(d => d.jobKind === 'interview' && new Date(d.dueAt).getTime() > now)
  if (!next) return null
  // falls back to a matching posting when the interview didn't come with its own link
  const match = postings.find(p => p.company === next.company && p.role === next.role)
  const url = next.url ?? match?.url ?? null
  const resume = next.resume ?? match?.resume ?? null

  return (
    <Tile tone="teal" cols={2} label="Interview prep" open={APPS.tracker} aside={countdown(next.dueAt, now)}>
      <div className="relative flex flex-col gap-1">
        <span className="text-[22px] font-bold leading-tight">{next.company ?? next.name}</span>
        <span className="text-[13px] text-ink-soft">{[next.role, next.title !== 'Interview' ? next.title : null].filter(Boolean).join(' · ')}</span>
        <span className="text-accent font-mono text-[15px] font-semibold">{when(next.dueAt)}</span>
      </div>
      {/* links to the job and the resume version sent, only what's known */}
      {(url || resume) && (
        <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {url && url !== '#' && <a href={url} target="_blank" rel="noreferrer" className="text-accent font-semibold underline underline-offset-4">Job posting</a>}
          {resume && <span className="text-ink-soft">Resume: {resume}</span>}
        </div>
      )}
    </Tile>
  )
}
