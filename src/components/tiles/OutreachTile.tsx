import { useRef, useState } from 'react'
import Tile from '../Tile'
import { useNow } from '../../hooks/useNow'
import { copyThenOpen, GROUP_LABEL, isShown, LINKEDIN_NOTE, NOTE_MAX, noteCount, type OutreachAction } from '../../data/outreach'
import type { OutreachDraft } from '../../data/types'

type Props = {
  drafts: OutreachDraft[]
  // saves a decision, missing in sample mode so the buttons still move locally
  onDecide?: (id: string, action: OutreachAction, note?: string) => Promise<boolean>
}

// the people to reach out to today, one note to copy into linkedin, then i send it myself
export default function OutreachTile({ drafts, onDecide }: Props) {
  // statuses i changed on this screen while the save finishes, so rows move right away
  const [moved, setMoved] = useState<Record<string, OutreachDraft['status']>>({})
  // notes i've edited in the box, keyed by draft id
  const [edits, setEdits] = useState<Record<string, string>>({})
  // the note boxes by draft id, so a failed copy can select the text
  const boxes = useRef<Record<string, HTMLTextAreaElement | null>>({})
  // the draft whose copy and open is still running, set in the tap itself so a fast second tap is ignored
  const pending = useRef<string | null>(null)
  // the same id as state, so its button can show as disabled while the tap runs
  const [busy, setBusy] = useState<string | null>(null)
  // a save that didn't go through, and a note about copying
  const [failed, setFailed] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  // the drafts with my local changes applied, only the ones that still belong on the tile, checked once a minute
  const now = useNow(60_000)
  const rows = drafts.map(d => ({ ...d, status: moved[d.id] ?? d.status })).filter(d => isShown(d.status, d.decidedAt, now))
  const waiting = rows.filter(d => d.status === 'new' || d.status === 'approved').length

  // saves one decision, moves the row right away and drops my change again if the save didn't go through
  async function save(id: string, action: OutreachAction, status: OutreachDraft['status'], note?: string): Promise<boolean> {
    setFailed(null)
    setMoved(m => ({ ...m, [id]: status }))
    const ok = onDecide ? await onDecide(id, action, note) : true
    if (!ok) {
      setMoved(m => {
        const next = { ...m }
        delete next[id]
        return next
      })
      setFailed('That didn’t save, try again.')
    }
    return ok
  }

  // copies the note and opens the profile in the same tap, then saves the edited note as approved
  function copyAndOpen(d: (typeof rows)[number]) {
    // a tap while the last one is still running does nothing
    if (pending.current) return
    pending.current = d.id
    setBusy(d.id)
    setInfo(null)
    copyThenOpen({
      note: edits[d.id] ?? d.note,
      url: d.profileUrl,
      copy: t => navigator.clipboard.writeText(t),
      approve: d.status === 'new' || d.status === 'approved' ? n => save(d.id, 'approve', 'approved', n) : undefined,
      open: u => window.open(u, '_blank', 'noopener'),
    }).then(res => {
      // a refused copy leaves the note selected so one long press copies it
      if (!res.copied) {
        boxes.current[d.id]?.select()
        setInfo("Couldn't copy, the note is selected")
      }
    }).finally(() => {
      // free for the next tap once the save has finished
      pending.current = null
      setBusy(null)
    })
  }

  // copies the follow-up text for someone i already sent a note to
  async function copyFollowup(d: (typeof rows)[number]) {
    setInfo(null)
    try {
      await navigator.clipboard.writeText(d.followup ?? '')
      setInfo(`Follow-up for ${d.name.split(' ')[0]} copied.`)
    } catch {
      setInfo('Couldn’t copy on this device, select the follow-up and copy it by hand.')
    }
  }

  return (
    <Tile tone="blue" cols={2} label="Reach out" aside={`${waiting} to reach out`}>
      {rows.length ? (
        <ul className="relative m-0 flex list-none flex-col gap-2.5 p-0">
          {rows.slice(0, 5).map(d => {
            const count = noteCount(edits[d.id] ?? d.note)
            return (
              <li key={d.id} className="flex flex-col gap-2 rounded-[14px] bg-glass px-3.5 py-3">
                {/* who it is, where they work, and which group they're in */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block font-semibold leading-snug">{d.name}</span>
                    <span className="block text-[13px] text-ink-soft">{[d.title, d.company].filter(Boolean).join(' · ')}</span>
                  </div>
                  <span className="shrink-0 rounded-full border border-glass-edge px-2 py-0.5 font-mono text-[11px] text-ink-soft">{GROUP_LABEL[d.groupKind]}</span>
                </div>
                {/* how i found them, in one line */}
                {d.why && <p className="text-accent m-0 text-[13px] leading-relaxed">{d.why}</p>}

                {d.status !== 'sent' && (
                  <>
                    {/* the note i'll paste, editable, with a counter that goes red past linkedin's limit */}
                    <textarea
                      value={edits[d.id] ?? d.note}
                      ref={el => {
                        boxes.current[d.id] = el
                      }}
                      onChange={e => setEdits(x => ({ ...x, [d.id]: e.target.value }))}
                      maxLength={NOTE_MAX}
                      rows={3}
                      aria-label={`Note for ${d.name}`}
                      className="w-full resize-y rounded-[10px] border border-glass-edge bg-transparent px-3 py-2 text-[13px] text-ink"
                    />
                    <span className={`font-mono text-[11px] ${count.over ? 'text-coral' : 'text-ink-soft'}`}>
                      {count.chars}/{LINKEDIN_NOTE}{count.over ? ' · over linkedin’s limit' : ''}
                    </span>
                    {/* copies the note, saves it as approved and opens their profile */}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => copyAndOpen(d)} disabled={busy === d.id} className="disabled:opacity-60 min-h-11 rounded-[10px] bg-gold px-3.5 text-sm font-semibold text-on-gold transition-transform">
                        Copy note & open profile
                      </button>
                      {/* once approved, the note can be marked sent after i send it */}
                      {d.status === 'approved' && (
                        <button type="button" onClick={() => save(d.id, 'sent', 'sent')} className="min-h-11 rounded-[10px] border border-glass-edge px-3.5 text-sm text-ink transition-transform">
                          Mark sent
                        </button>
                      )}
                      {/* a draft i don't want to send just drops off the list */}
                      {d.status === 'new' && (
                        <button type="button" onClick={() => save(d.id, 'skip', 'skipped')} className="min-h-11 rounded-[10px] border border-glass-edge px-3.5 text-sm text-ink transition-transform">
                          Skip
                        </button>
                      )}
                    </div>
                  </>
                )}

                {/* after i've sent it, the follow-up text is one tap away */}
                {d.status === 'sent' && d.followup && (
                  <button type="button" onClick={() => copyFollowup(d)} className="min-h-11 self-start rounded-[10px] border border-glass-edge px-3.5 text-sm text-ink transition-transform">
                    Copy follow-up
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="relative m-0 text-ink-soft">No one queued today</p>
      )}
      {info && <p className="relative m-0 text-[13px] text-ink-soft" role="status">{info}</p>}
      {failed && <p className="relative m-0 text-sm text-coral" role="alert">{failed}</p>}
    </Tile>
  )
}
