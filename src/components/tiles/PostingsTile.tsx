import Tile from '../Tile'
import GrowBar from '../motion/GrowBar'
import type { Posting } from '../../data/types'

// new internship postings, best match first, each with a bar for how well my resume fits
export default function PostingsTile({ postings }: { postings: Posting[] }) {
  const sorted = [...postings].sort((a, b) => b.match - a.match)

  return (
    <Tile cols={2} rows={2} label="New postings" aside={`${postings.length} since yesterday`}>
      <ul className="relative m-0 flex list-none flex-col gap-2.5 p-0">
        {sorted.map((p, i) => {
          // strong matches get gold, the rest get blue
          const color = p.match >= 80 ? 'var(--gold)' : 'var(--blue-soft)'
          return (
            <li key={p.id}>
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col gap-2 rounded-[14px] bg-glass px-3.5 py-3 text-ink no-underline transition-colors duration-300 hover:bg-white/[0.07]"
              >
                <span className="flex justify-between gap-2">
                  <span className="font-semibold">{p.role}</span>
                  <span className="font-mono text-[13px]" style={{ color }}>{p.match}%</span>
                </span>
                <span className="text-[13px] text-[#A9B4C6]">
                  {p.company} · {p.location} · {p.resume} resume
                </span>
                <span className="h-1 rounded-sm bg-white/[0.06]">
                  <GrowBar delay={0.5 + i * 0.08} className="h-1 rounded-sm" style={{ width: `${p.match}%`, background: color }} />
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </Tile>
  )
}
