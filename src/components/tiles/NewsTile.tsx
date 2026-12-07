import Tile from '../Tile'
import type { Headline } from '../../data/types'
import EmptyNote from '../EmptyNote'
import { Newspaper } from 'lucide-react'

// a dot for the mood of each headline
const mood = (s: number | null) => (s == null || s === 0 ? 'var(--ink-soft)' : s > 0 ? 'var(--up)' : 'var(--down)')

// the latest headlines about the stocks i hold or watch
export default function NewsTile({ news }: { news: Headline[] }) {
  return (
    <Tile cols={2} label="Headlines" aside="finnhub">
      {news.length ? (
        <ul className="relative m-0 flex list-none flex-col p-0">
          {news.slice(0, 7).map(n => (
            <li key={n.id} className="border-t border-line">
              {/* only a link when there is an address, so a tap never opens a blank copy of the app */}
              <a href={n.url ?? undefined} target={n.url ? '_blank' : undefined} rel="noreferrer" className="flex min-h-11 items-start gap-3 py-2.5 text-ink no-underline hover:text-blue-soft">
                <span className="mt-[7px] size-2 shrink-0 rounded-full" style={{ background: mood(n.sentiment) }} aria-hidden="true" />
                <span className="w-12 shrink-0 font-mono text-xs text-ink-soft">{n.ticker}</span>
                {/* long headlines stop at three lines so one story never takes over the phone */}
                <span className="line-clamp-3 min-w-0 flex-1 break-words">{n.headline}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote icon={Newspaper}>No headlines yet.</EmptyNote>
      )}
    </Tile>
  )
}
