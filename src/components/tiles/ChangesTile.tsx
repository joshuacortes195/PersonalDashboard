import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import type { JobChange } from '../../data/types'
import EmptyNote from '../EmptyNote'
import { ArrowRightLeft } from 'lucide-react'

// how each stage reads in the list
const NAME: Record<string, string> = { saved: 'Saved', applied: 'Applied', oa: 'OA', interview: 'Interview', offer: 'Offer', rejected: 'Rejected' }
// stage colors, the good news ones stand out
const COLOR: Record<string, string> = { oa: 'var(--blue-soft)', interview: 'var(--gold)', offer: 'var(--teal)', rejected: 'var(--ink-soft)' }

// the latest moves on my tracker, mostly from emails
export default function ChangesTile({ changes }: { changes: JobChange[] }) {
  return (
    <Tile cols={2} label="Recent moves" open={APPS.tracker} aside="from gmail and resumefit">
      {changes.length ? (
        <ul className="relative m-0 flex list-none flex-col p-0">
          {changes.slice(0, 6).map(c => (
            <li key={c.id} className="flex items-center gap-3 border-t border-line py-2.5">
              <span className="w-20 shrink-0 font-mono text-xs" style={{ color: COLOR[c.to] ?? 'var(--ink)' }}>{NAME[c.to] ?? c.to}</span>
              <span className="min-w-0 flex-1 truncate">{c.title}{c.company ? ` · ${c.company}` : ''}</span>
              <span className="shrink-0 font-mono text-xs text-ink-soft">{new Date(c.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote icon={ArrowRightLeft}>No moves yet.</EmptyNote>
      )}
    </Tile>
  )
}
