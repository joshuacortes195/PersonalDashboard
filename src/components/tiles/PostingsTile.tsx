import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import GrowBar from '../motion/GrowBar'
import type { Posting } from '../../data/types'
import { useNow } from '../../hooks/useNow'
import { listed, isNewSince } from '../../lib/new-postings'
import { canAutoApply, type AutoApplyClient } from '../../lib/auto-apply'
import AutoApplySheet from '../AutoApplySheet'
import { parseJobLink } from '../../lib/job-link'

// remembers whether i left the list open or closed
const OPEN_KEY = 'josh.hq:postings-open'

// tracker postings only come with a title, so resumefit can't really score them
const titleOnly = (p: Posting) => p.source === 'tracker' || p.match == null

// new internship postings, folded into one line until i open it
// since is when i last opened the jobs page, postings after it get a small new tag
export default function PostingsTile({ postings, since, autoApply }: { postings: Posting[]; since?: number; autoApply: AutoApplyClient }) {
  const [open, setOpen] = useState(() => localStorage.getItem(OPEN_KEY) === 'yes')
  // the posting whose auto apply sheet is up, null when none is open
  const [applying, setApplying] = useState<Posting | null>(null)
  // the small note under the paste button when the clipboard had no usable link
  const [pasteNote, setPasteNote] = useState<string | null>(null)
  const dayAgo = useNow(60_000) - 86400_000
  const recent = postings.filter(p => new Date(p.postedAt).getTime() > dayAgo)

  // best fit on top, newest first on a tie, and anything under the floor left out
  const sorted = listed(postings)
    .sort((a, b) => (b.match ?? 0) - (a.match ?? 0) || b.postedAt.localeCompare(a.postedAt))
    .slice(0, 10)
  const top = sorted[0]

  // opens or closes the list and remembers it
  const toggle = () => {
    setOpen(o => {
      localStorage.setItem(OPEN_KEY, o ? 'no' : 'yes')
      return !o
    })
  }

  // reads a link off the clipboard and opens the auto apply sheet for it
  async function paste() {
    setPasteNote(null)
    let text: string
    try {
      text = await navigator.clipboard.readText()
    } catch {
      setPasteNote('Could not read the clipboard, allow paste and try again')
      return
    }
    const job = parseJobLink(text)
    if (!job) {
      setPasteNote('Copy a job link first, it has to start with https')
      return
    }
    // a posting made up from the link, the sheet only needs the title, company and link
    setApplying({ id: `pasted-${Date.now()}`, role: job.role || 'Job posting', company: job.company, location: '', url: job.url, match: null, resume: null, postedAt: new Date().toISOString(), source: 'pasted' })
  }

  return (
    <Tile cols={2} rows={open ? 2 : 1} label="New postings" open={APPS.jobs} aside={`${recent.length} since yesterday`}>
      {/* the fold, shows the best pick while closed */}
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="relative flex min-h-11 items-center justify-between gap-3 rounded-[14px] bg-glass px-3.5 py-2.5 text-left text-ink transition-colors hover:bg-white/[0.07]"
      >
        <span className="min-w-0 text-sm">
          {open ? (
            `Top ${sorted.length} of ${postings.length} by fit`
          ) : top ? (
            <>
              <span className="text-ink-soft">Top pick: </span>
              <span className="font-semibold">{top.company}</span>
              <span className="text-ink-soft"> · {top.role}</span>
            </>
          ) : (
            'No new postings yet'
          )}
        </span>
        <ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* paste a posting link from the clipboard, opens the same auto apply sheet */}
      <div className="flex items-center gap-3">
        <button type="button" onClick={paste} className="min-h-11 rounded-[10px] border border-glass-edge px-3.5 text-sm text-ink">
          Paste a job link
        </button>
        {pasteNote && <p role="status" className="m-0 min-w-0 text-[12px] text-ink-soft">{pasteNote}</p>}
      </div>

      {open && sorted.length > 0 && (
        <ul className="relative m-0 flex list-none flex-col gap-2.5 p-0">
          {sorted.map((p, i) => {
            const guessed = titleOnly(p)
            // strong matches get gold, the rest get blue
            const color = (p.match ?? 0) >= 80 ? 'var(--gold)' : 'var(--blue-soft)'
            return (
              <li key={p.id}>
                {/* the card holds the link and the auto apply button side by side in the column */}
                <div className="flex flex-col rounded-[14px] bg-glass transition-colors duration-300 hover:bg-white/[0.07]">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-col gap-1.5 rounded-[14px] px-3.5 pb-2 pt-3 text-ink no-underline"
                  >
                    {/* the company on its own line so it's the first thing i see */}
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold uppercase tracking-wide text-ink-soft">{p.company}</span>
                        {/* tiny tag for postings added since my last visit */}
                        {since != null && isNewSince(p, since) && (
                          <span className="rounded-full bg-gold/20 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-gold">new</span>
                        )}
                      </span>
                      {guessed ? (
                        <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[11px] text-ink-soft">title match</span>
                      ) : (
                        <span className="font-mono text-[13px]" style={{ color }}>{p.match}%</span>
                      )}
                    </span>
                    <span className="font-semibold">{p.role}</span>
                    <span className="text-[13px] text-[#A9B4C6]">{[p.location, p.resume && `${p.resume} resume`].filter(Boolean).join(' · ')}</span>
                    {!guessed && (
                      <span className="h-1 rounded-sm bg-white/[0.06]">
                        <GrowBar delay={0.1 + i * 0.05} className="h-1 rounded-sm" style={{ width: `${p.match}%`, background: color }} />
                      </span>
                    )}
                  </a>
                  {/* opens the sheet that queues this posting for resumefit to apply, only for https links */}
                  {canAutoApply(p.url) && (
                    <div className="px-3.5 pb-2.5">
                      <button type="button" onClick={() => setApplying(p)} className="min-h-11 rounded-[10px] border border-glass-edge px-3.5 text-sm text-ink transition-transform">
                        Auto Apply
                      </button>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {/* the auto apply sheet for the posting i tapped */}
      {applying && <AutoApplySheet client={autoApply} posting={applying} onClose={() => setApplying(null)} />}
    </Tile>
  )
}
