import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { Posting } from '../data/types'
import { applyInputFor, bestResumeId, queueApply, type AutoApplyClient, type Resume } from '../lib/auto-apply'
import { FocusStage } from '../ui'

// the words shown once a posting is queued, resumefit picks it up on its next check
export const QUEUED_TEXT = 'Queued. ResumeFit picks it up on its next check (about an hour at most), see Auto Apply below for the result.'

// the panel itself, the resume picker, the posting and the queue button. split out so it can be drawn without the portal
// onBusy tells the sheet while a queue call is running, so closing waits for it
export function AutoApplyPanel({ client, posting, onClose, onBusy }: { client: AutoApplyClient; posting: Posting; onClose: () => void; onBusy?: (busy: boolean) => void }) {
  // the resumes once they load, null while the list is still coming
  const [resumes, setResumes] = useState<Resume[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // the resume i picked, starts on the posting's best one
  const [resumeId, setResumeId] = useState<string | null>(null)
  // true while the queue call is running, so a second tap does nothing
  const [pending, setPending] = useState(false)
  // the message after a queue attempt, success or the error resumefit sent
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  // ids for the label and the message so the select is labeled
  const selectId = useId()
  const panel = useRef<HTMLDivElement>(null)

  // loads the resumes once, then preselects the one whose name matches the posting
  useEffect(() => {
    let live = true
    client.resumes().then(
      list => {
        if (!live) return
        setResumes(list)
        setResumeId(bestResumeId(list, posting.resume))
      },
      err => {
        if (live) setLoadError(err instanceof Error ? err.message : 'Could not load resumes')
      },
    )
    return () => {
      live = false
    }
  }, [client, posting.resume])

  // the panel takes focus when it opens, and focus goes back to the button that opened it on close
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    panel.current?.focus()
    return () => opener?.focus?.()
  }, [])

  // tells the sheet about the queue call, so closing is blocked while it runs
  useEffect(() => {
    onBusy?.(pending)
  }, [pending, onBusy])

  // sends the posting and the picked resume, one tap at a time
  async function queue() {
    if (!resumeId || !resumes || pending || result?.ok) return
    setPending(true)
    setResult(null)
    const res = await queueApply(client, applyInputFor(posting, resumeId))
    setPending(false)
    setResult(res.ok ? { ok: true, text: QUEUED_TEXT } : { ok: false, text: res.error })
  }

  // true when the posting names a resume and the list doesn't have one by that name, so the note can say so
  const bestMissing = !!posting.resume && resumes !== null && bestResumeId(resumes, posting.resume) === null
  // true when the list came back empty, so the picker says there is nothing to pick
  const none = resumes !== null && resumes.length === 0

  return (
    <div
      ref={panel}
      tabIndex={-1}
      className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-[rgb(10_13_22/0.95)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-[14vh] md:w-[520px] md:-translate-x-1/2 md:rounded-[24px] md:border-b"
    >
      {/* the label and the close button, the close is locked while a queue call runs */}
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <p className="eyebrow m-0">Auto Apply</p>
        <button type="button" onClick={onClose} disabled={pending} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:text-ink disabled:opacity-40">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:pb-6">
        {/* the posting this is for */}
        <h3 className="m-0 mt-1 text-lg font-semibold leading-snug">{posting.role}</h3>
        <p className="m-0 mt-0.5 text-[13px] text-ink-soft">{posting.company}</p>

        {/* the resume picker, one row tall on the phone so it's an easy tap */}
        <label htmlFor={selectId} className="mt-5 block text-[13px] text-ink-soft">Resume</label>
        <select
          id={selectId}
          value={resumeId ?? ''}
          onChange={e => setResumeId(e.target.value || null)}
          disabled={!resumes || none || pending || !!result?.ok}
          className="mt-1.5 min-h-11 w-full rounded-[10px] border border-glass-edge bg-[rgb(10_13_22)] px-3 text-ink disabled:opacity-60"
        >
          {/* the first line shows the list state: loading, a load error, an empty list or the pick prompt */}
          <option value="">
            {loadError ? "Couldn't load resumes" : none ? 'No resumes in ResumeFit yet' : resumes ? 'Pick a resume' : 'Loading resumes...'}
          </option>
          {(resumes ?? []).map(r => (
            <option key={r.id} value={r.id}>{r.name}{r.isBase ? ' (base)' : ''}</option>
          ))}
        </select>
        {/* says so when the resume the posting was matched to isn't in the list */}
        {bestMissing && <p className="m-0 mt-2 text-[13px] text-gold">No resume named {posting.resume} here, pick one.</p>}
        {loadError && <p role="alert" className="m-0 mt-2 text-sm text-coral">{loadError}</p>}

        {/* queues the posting, then shows what happened */}
        <button
          type="button"
          onClick={queue}
          disabled={!resumeId || pending || !!result?.ok}
          aria-busy={pending}
          className="mt-5 min-h-11 w-full rounded-[10px] bg-gold px-4 text-sm font-semibold text-on-gold disabled:opacity-60"
        >
          {pending ? 'Queuing...' : 'Queue Auto Apply'}
        </button>
        {result && (
          <p role={result.ok ? 'status' : 'alert'} className={`m-0 mt-3 text-sm ${result.ok ? 'text-up' : 'text-coral'}`}>
            {result.text}
          </p>
        )}
        {/* a plain way out at the bottom, locked while the queue call runs */}
        <button type="button" onClick={onClose} disabled={pending} className="mt-4 min-h-11 w-full rounded-[10px] border border-glass-edge px-4 text-sm text-ink disabled:opacity-40">
          Done
        </button>
      </div>
    </div>
  )
}

// the sheet for one posting, drawn into the page body so no tile can sit on top of it
export default function AutoApplySheet({ client, posting, onClose }: { client: AutoApplyClient; posting: Posting; onClose: () => void }) {
  // true while a queue call runs, kept in a ref so the escape listener always sees the latest value
  const busy = useRef(false)
  // the panel reports its send state here, so escape and the backdrop wait for it
  const setBusy = useCallback((b: boolean) => {
    busy.current = b
  }, [])
  // the close that respects a running send
  const close = useCallback(() => {
    if (!busy.current) onClose()
  }, [onClose])

  // escape closes it, and the page behind stops scrolling while it's open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = before
      window.removeEventListener('keydown', onKey)
    }
  }, [close])

  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Auto Apply for ${posting.role}`}>
      {/* dims and blurs the page behind the sheet, the sheet itself stays sharp */}
      <FocusStage target={null} active />
      {/* the dimmed page behind, tapping it closes the sheet unless a send is running */}
      <button type="button" aria-label="Close" onClick={close} className="absolute inset-0 bg-transparent" />
      <AutoApplyPanel client={client} posting={posting} onClose={close} onBusy={setBusy} />
    </div>,
    document.body,
  )
}
