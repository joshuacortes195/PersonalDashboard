import { useState } from 'react'
import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import type { ReviewItem } from '../../data/types'

// how each stage reads on a button
const STAGE_NAME: Record<string, string> = { saved: 'Saved', applied: 'Applied', oa: 'OA', interview: 'Interview', offer: 'Offer', rejected: 'Rejected' }

type Props = {
  items: ReviewItem[]
  // sends my choice to resumefit, missing in sample mode
  onAct?: (id: string, body: { action: 'assign'; jobId: string; status: string } | { action: 'dismiss' }) => Promise<boolean>
}

// job emails resumefit couldn't place on its own, one tap to file or dismiss each
export default function ReviewTile({ items, onAct }: Props) {
  // emails i've already acted on vanish right away while the request finishes
  const [done, setDone] = useState<Set<string>>(new Set())
  const [failed, setFailed] = useState<string | null>(null)
  const left = items.filter(i => !done.has(i.id))

  // files or dismisses one email and puts it back if resumefit refused
  async function act(id: string, body: Parameters<NonNullable<Props['onAct']>>[1]) {
    setDone(d => new Set(d).add(id))
    setFailed(null)
    const ok = onAct ? await onAct(id, body) : true
    if (!ok) {
      setDone(d => {
        const next = new Set(d)
        next.delete(id)
        return next
      })
      setFailed('ResumeFit didn’t take that, try again.')
    }
  }

  return (
    <Tile cols={2} label="Needs a look" open={APPS.tracker} aside={`${left.length} email${left.length === 1 ? '' : 's'}`}>
      {left.length ? (
        <ul className="relative m-0 flex list-none flex-col gap-2.5 p-0">
          {left.slice(0, 5).map(item => (
            <li key={item.id} className="flex flex-col gap-2 rounded-[14px] bg-glass px-3.5 py-3">
              <div className="flex justify-between gap-2">
                <span className="font-semibold">{item.subject}</span>
                {item.receivedAt && <span className="shrink-0 font-mono text-xs text-ink-soft">{new Date(item.receivedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>}
              </div>
              <p className="m-0 line-clamp-2 text-[13px] text-[#A9B4C6]">{item.from ? `${item.from} · ` : ''}{item.snippet}</p>
              <div className="flex flex-wrap gap-2">
                {item.guess && (
                  <button
                    type="button"
                    onClick={() => act(item.id, { action: 'assign', jobId: item.guess!.jobId, status: item.guess!.status })}
                    className="min-h-11 rounded-[10px] bg-gold px-3.5 text-sm font-semibold text-on-gold transition-transform active:scale-[0.97]"
                  >
                    {STAGE_NAME[item.guess.status] ?? item.guess.status}: {item.guess.title ?? 'this job'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => act(item.id, { action: 'dismiss' })}
                  className="min-h-11 rounded-[10px] border border-glass-edge px-3.5 text-sm text-ink transition-transform active:scale-[0.97]"
                >
                  Not a job email
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="relative m-0 text-ink-soft">Inbox is sorted.</p>
      )}
      {failed && <p className="relative m-0 text-sm text-coral" role="alert">{failed}</p>}
    </Tile>
  )
}
