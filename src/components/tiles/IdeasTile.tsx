import { useState } from 'react'
import { Check, X } from 'lucide-react'
import Tile from '../Tile'
import type { Proposal } from '../../data/types'

// a word for how much work a pitch is
const SIZE: Record<NonNullable<Proposal['size']>, string> = { small: 'quick', medium: 'a few runs', large: 'big' }

type Props = {
  proposals: Proposal[]
  // missing in sample mode, so the buttons just hide the card there
  onDecide?: (id: string, status: 'approved' | 'skipped') => Promise<boolean>
}

// ideas the team came up with, one tap to approve (it joins the queue) or skip
export default function IdeasTile({ proposals, onDecide }: Props) {
  const [gone, setGone] = useState<Set<string>>(new Set())
  const [failed, setFailed] = useState<string | null>(null)
  const waiting = proposals.filter(p => p.status === 'new' && !gone.has(p.id))

  // hides the card right away so it feels instant, and brings it back if the save didn't go through
  async function decide(id: string, status: 'approved' | 'skipped') {
    setFailed(null)
    setGone(g => new Set(g).add(id))
    const ok = onDecide ? await onDecide(id, status) : true
    if (!ok) {
      setGone(g => {
        const next = new Set(g)
        next.delete(id)
        return next
      })
      setFailed('That didn’t save, try again.')
    }
  }

  return (
    <Tile tone="violet" label="Ideas for you" aside={`${waiting.length} waiting`}>
      {waiting.length ? (
        <ul className="relative m-0 flex list-none flex-col gap-2.5 p-0">
          {waiting.slice(0, 3).map(p => (
            <li key={p.id} className="flex flex-col gap-2 rounded-[14px] bg-white/[0.05] px-3.5 py-3">
              {/* what it is and which project it's for */}
              <div>
                <span className="block font-semibold leading-snug">{p.title}</span>
                <span className="font-mono text-xs text-ink-soft">
                  {p.project.toLowerCase()}{p.size ? ` · ${SIZE[p.size]}` : ''}
                </span>
              </div>
              {/* the pitch in plain words, and why it's worth doing */}
              <p className="m-0 text-[13px] leading-relaxed text-[#B9C3D3]">{p.pitch}</p>
              {p.why && <p className="text-accent m-0 text-[13px] leading-relaxed">{p.why}</p>}
              {/* approve sends it to the team's queue, skip drops it */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => decide(p.id, 'approved')}
                  className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#B3A1FF] px-3 text-sm font-semibold text-[#160E33] transition-transform active:scale-[0.97]"
                >
                  <Check size={16} aria-hidden="true" /> Do it
                </button>
                <button
                  type="button"
                  onClick={() => decide(p.id, 'skipped')}
                  className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-white/15 px-3 text-sm text-ink transition-transform active:scale-[0.97]"
                >
                  <X size={16} aria-hidden="true" /> Skip
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="relative m-0 text-[13px] text-ink-soft">All caught up. New ideas from the team show up here.</p>
      )}
      {failed && <p className="relative m-0 text-[13px] text-down" role="status">{failed}</p>}
    </Tile>
  )
}
