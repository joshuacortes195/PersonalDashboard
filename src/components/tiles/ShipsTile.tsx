import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import { useNow } from '../../hooks/useNow'
import { ProgressButton } from '../../ui'
import type { Ship } from '../../data/types'

// "just now", "40m ago", "5h ago", "3d ago"
function ago(iso: string, now: number) {
  const m = Math.round((now - new Date(iso).getTime()) / 60000)
  if (m < 2) return 'just now'
  if (m < 60) return `${m}m ago`
  if (m < 60 * 24) return `${Math.round(m / 60)}h ago`
  return `${Math.round(m / 1440)}d ago`
}

// a go is good for this long before github has to have picked it up, same as the server's window
const GO_WINDOW_MS = 90 * 60 * 1000

// the go button on a waiting change, or what happened after i tapped it
function GoRow({ ship, now, onGo }: { ship: Ship; now: number; onGo?: (id: string) => Promise<boolean> }) {
  const [tapped, setTapped] = useState(false)
  const [failed, setFailed] = useState(false)
  const approved = tapped || (!!ship.approvedAt && now - new Date(ship.approvedAt).getTime() < GO_WINDOW_MS)
  // server code and the database still need a deploy after the merge
  const server = ship.project === 'Dashboard' && !!ship.summary?.includes('supabase/')

  // sends the go, and throws when it didn't save so the button shows it failed
  async function go() {
    setFailed(false)
    const ok = onGo ? await onGo(ship.id) : true
    if (ok) setTapped(true)
    else {
      setFailed(true)
      throw new Error('go did not save')
    }
  }

  // older entries, or sample mode, can't take a go from here
  if (!onGo || !ship.canGo) return <p className="m-0 text-gold">Tell me "go" in our chat and I'll put it live.</p>
  if (approved) {
    return (
      <p className="m-0 flex items-center gap-1.5 text-gold" role="status">
        <Check size={15} aria-hidden="true" /> Approved. It goes live within half an hour{server ? ', then I deploy the server part' : ''}.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      {/* one tap ships exactly what's described above */}
      {/* the bar fills while it sends, the big gold button is the one main action here */}
      <ProgressButton
        onRun={go}
        workingLabel="Sending…"
        data-magnetic
        className="flex min-h-11 items-center justify-center gap-1.5 rounded-[12px] bg-gold px-3 text-sm font-semibold text-on-gold"
      >
        <Check size={16} aria-hidden="true" /> Go, put it live
      </ProgressButton>
      {failed && <p className="m-0 text-down" role="status">That didn’t save, try again.</p>}
    </div>
  )
}

// the team log: what went live on its own and what's waiting for me to say go, waiting ones first
// wide takes the whole row when there are no pitches waiting next to it
export default function ShipsTile({ ships, wide = true, onGo }: { ships: Ship[]; wide?: boolean; onGo?: (id: string) => Promise<boolean> }) {
  const now = useNow(60_000)
  const [open, setOpen] = useState<string | null>(null)
  const waiting = ships.filter(s => s.status === 'waiting')
  const list = [...waiting, ...ships.filter(s => s.status === 'shipped')].slice(0, 6)

  return (
    <Tile tone="teal" cols={wide ? 2 : 1} label="Ships" open={APPS.github} aside={waiting.length ? `${waiting.length} waiting on you` : `${ships.length} logged`}>
      {list.length ? (
        <ul className="relative m-0 flex list-none flex-col gap-2 p-0">
          {list.map(s => {
            const expanded = open === s.id
            return (
              <li key={s.id} className="rounded-[14px] bg-white/[0.05]">
                {/* the row itself, tapping it shows what changed */}
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : s.id)}
                  aria-expanded={expanded}
                  className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2.5 text-left"
                >
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${s.status === 'waiting' ? 'breathe bg-gold' : 'bg-teal'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{s.title}</span>
                    <span className="block font-mono text-xs text-ink-soft">
                      {s.status === 'waiting' ? 'needs you' : 'live'} · {s.project.toLowerCase()} · {ago(s.at, now)}
                    </span>
                  </span>
                  <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-ink-soft transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {/* the plain words on what changed, and a link to the code */}
                {expanded && (
                  <div className="flex flex-col gap-2 px-3.5 pb-3 text-[13px] leading-relaxed text-ink-soft">
                    {s.summary && <p className="m-0">{s.summary}</p>}
                    {s.status === 'waiting' && <GoRow ship={s} now={now} onGo={onGo} />}
                    {s.link && (
                      <a href={s.link} target="_blank" rel="noreferrer" className="text-accent font-semibold underline-offset-4 hover:underline">
                        See the changes
                      </a>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="relative m-0 text-[13px] text-ink-soft">Nothing shipped yet. New changes show up here as soon as they go live.</p>
      )}
    </Tile>
  )
}
