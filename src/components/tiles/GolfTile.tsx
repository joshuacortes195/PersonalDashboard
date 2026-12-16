import { useState } from 'react'
import Tile from '../Tile'
import { APPS } from '../../lib/apps'
import type { GolfDeal } from '../../data/types'
import EmptyNote from '../EmptyNote'
import { Flag } from 'lucide-react'
import { isWeekendDeal } from '../../lib/golf-weekend'

// golfnow hot deals from my email, newest first, each one taps through to book
export default function GolfTile({ deals }: { deals: GolfDeal[] }) {
  // weekend chip narrows the list to saturday and sunday tee times
  const [weekend, setWeekend] = useState(false)
  const shown = weekend ? deals.filter(isWeekendDeal) : deals
  return (
    <Tile tone="gold" cols={2} label="Golf hot deals" open={APPS.golfnow} aside="golfnow">
      {deals.length ? (
        <>
        <button
          type="button"
          onClick={() => setWeekend(w => !w)}
          aria-pressed={weekend}
          className={`mb-2 min-h-11 self-start rounded-full border px-4 text-[13px] font-semibold transition-colors ${weekend ? 'border-ink bg-white/15' : 'border-line'}`}
        >
          Weekend
        </button>
        {shown.length === 0 && <p className="m-0 text-[13px] text-ink-soft">No weekend deals right now.</p>}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {shown.slice(0, 4).map(d => (
            <li key={d.id}>
              <a href={d.url ?? 'https://www.golfnow.com/'} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-[12px] bg-white/[0.05] px-3 py-2.5 text-ink no-underline transition-colors hover:bg-white/[0.09]">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                    {d.course ?? d.subject}
                    {/* small tag for deals under the usual price */}
                    {d.belowUsual && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Good price</span>}
                  </span>
                  <span className="block text-[13px]">{d.teeTime ?? new Date(d.receivedAt).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                </span>
                {d.price != null && (
                  <span className="shrink-0 text-right font-mono">
                    <span className="block text-lg font-bold">${d.price}</span>
                    {d.originalPrice != null && <span className="block text-xs line-through opacity-70">${d.originalPrice}</span>}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
        </>
      ) : (
        <EmptyNote icon={Flag}>No deals yet. Turn on Hot Deal alerts in GolfNow for your courses.</EmptyNote>
      )}
    </Tile>
  )
}
