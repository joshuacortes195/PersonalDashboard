import { PULL_AT } from '../hooks/usePullToRefresh'

// the small spinner that slides down while pulling and spins while the data reloads
export default function PullIndicator({ pull, busy, fresh }: { pull: number; busy: boolean; fresh: boolean }) {
  // small note that fades in after a good refresh
  if (!pull && !busy) {
    return (
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center md:hidden"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)', opacity: fresh ? 1 : 0, transition: 'opacity .4s ease' }}
      >
        <span className="glass rounded-full px-3 py-1 text-[11px] font-medium text-ink">{fresh ? 'Updated just now' : ''}</span>
      </div>
    )
  }
  // while loading it rests a little below the top, otherwise it follows the finger
  const y = busy ? 48 : pull
  const ready = pull >= PULL_AT
  return (
    <div
      role="status"
      aria-label={busy ? 'Refreshing' : ready ? 'Release to refresh' : 'Pull to refresh'}
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center md:hidden"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      {/* the glass bubble holding the ring */}
      <div
        className="glass grid size-9 place-items-center rounded-full"
        style={{ transform: `translateY(${y - 36}px)`, opacity: busy ? 1 : Math.min(1, pull / 40), transition: pull ? 'none' : 'transform .3s ease, opacity .3s ease' }}
      >
        <svg viewBox="0 0 24 24" className={`size-5 text-ink ${busy ? 'animate-spin' : ''}`} style={busy ? undefined : { transform: `rotate(${pull * 4}deg)` }} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M12 3a9 9 0 1 0 9 9" opacity={ready || busy ? 1 : 0.55} />
        </svg>
      </div>
    </div>
  )
}
