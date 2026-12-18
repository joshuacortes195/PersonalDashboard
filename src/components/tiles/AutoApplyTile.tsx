import { useEffect, useState } from 'react'
import Tile from '../Tile'
import { STATUS_LABEL, type ApplyRequest, type ApplyStatus, type AutoApplyClient } from '../../lib/auto-apply'

// how many of the newest requests the tile shows
const SHOWN = 5

// the color each status chip uses, only the colors the dashboard already has
const CHIP: Record<ApplyStatus, string> = {
  queued: 'var(--blue-soft)',
  running: 'var(--blue-soft)',
  applied: 'var(--up)',
  needs_review: 'var(--gold)',
  failed: 'var(--coral)',
  canceled: 'var(--ink-soft)',
}

// a short date for a request, like "Dec 18"
const shortDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '')

// the last few requests with a status chip each, drawn on its own so it can be tested without loading
export function RequestRows({ rows }: { rows: ApplyRequest[] }) {
  return (
    <ul className="relative m-0 flex list-none flex-col gap-2 p-0">
      {rows.map(r => (
        <li key={r.id} className="flex flex-col gap-1 rounded-[14px] bg-glass px-3.5 py-2.5">
          {/* the posting and its status chip */}
          <div className="flex items-start justify-between gap-2">
            <span className="min-w-0 text-sm leading-snug">
              <span className="font-semibold">{r.title}</span>
              {r.company && <span className="text-ink-soft"> · {r.company}</span>}
            </span>
            <span className="inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[11px]" style={{ color: CHIP[r.status], borderColor: CHIP[r.status] }}>
              {STATUS_LABEL[r.status]}
            </span>
          </div>
          {/* when it was queued and, when resumefit says why, the note */}
          <span className="text-[12px] text-ink-soft">
            {shortDate(r.createdAt)}
            {r.message && <> · {r.message}</>}
          </span>
        </li>
      ))}
    </ul>
  )
}

// the auto apply status list on the jobs page, loads the last requests when the page opens
export default function AutoApplyTile({ client }: { client: AutoApplyClient }) {
  // null while the list is loading, the newest rows once it's in
  const [rows, setRows] = useState<ApplyRequest[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  // loads once when the page opens, and ignores the answer if the page closed first
  useEffect(() => {
    let live = true
    client.requests().then(
      list => {
        if (live) setRows(list.slice(0, SHOWN))
      },
      err => {
        if (live) setError(err instanceof Error ? err.message : 'Could not load auto apply')
      },
    )
    return () => {
      live = false
    }
  }, [client])

  return (
    <Tile cols={2} label="Auto Apply" aside={rows ? `last ${rows.length}` : undefined}>
      {/* room for the list while it loads, so the tile doesn't jump */}
      {!rows && !error && <p className="relative m-0 min-h-[72px] text-[13px] text-ink-soft">Loading requests...</p>}
      {rows && (rows.length ? <RequestRows rows={rows} /> : <p className="relative m-0 text-[13px] text-ink-soft">No auto applies yet. Tap Auto Apply on a posting.</p>)}
      {error && <p role="alert" className="relative m-0 text-sm text-coral">{error}</p>}
    </Tile>
  )
}
