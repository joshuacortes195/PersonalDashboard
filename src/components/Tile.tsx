import { useContext, type CSSProperties, type ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { StaleHint } from '../lib/stale-hint'
import AppLink from './AppLink'
import type { AppTarget } from '../lib/apps'

// the color each tile can be, plain glass or glass tinted with one of the accent colors
export type Tone = 'glass' | 'gold' | 'blue' | 'violet' | 'coral' | 'teal'

// the tint behind the glass and the color the tile's big numbers use
const tones: Record<Tone, { tint: string; accent: string }> = {
  glass: { tint: 'transparent', accent: 'var(--ink)' },
  gold: { tint: 'var(--gold)', accent: 'var(--gold)' },
  blue: { tint: 'var(--blue)', accent: 'var(--blue-soft)' },
  violet: { tint: 'var(--violet)', accent: '#B3A1FF' },
  coral: { tint: 'var(--coral)', accent: '#FF9A8D' },
  teal: { tint: 'var(--teal)', accent: 'var(--teal)' },
}

type Props = {
  tone?: Tone
  // how many columns and rows of the grid the tile covers on wide screens
  cols?: 1 | 2
  rows?: 1 | 2
  // takes half the row on a phone instead of the full width
  half?: boolean
  label: string
  aside?: ReactNode
  // the app this tile opens from the little arrow in its corner
  open?: AppTarget | null
  className?: string
  children: ReactNode
}

// moves the spotlight on a tile to wherever the mouse is
function trackSpot(e: React.PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - box.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - box.top}px`)
}

// one box on the bento grid: frosted glass, tinted with its color, with a title row on top
export default function Tile({ tone = 'glass', cols = 1, rows = 1, half = false, label, aside, open, className, children }: Props) {
  // the phone grid has two columns, most tiles take both and half tiles share a row
  const span = `${half ? 'col-span-1' : 'col-span-2'} ${cols === 2 ? 'md:col-span-2' : 'md:col-span-1'} ${rows === 2 ? 'md:row-span-2' : ''}`
  const { tint, accent } = tones[tone]
  const stale = useContext(StaleHint)
  // each tile's edge shine starts at a different moment so they don't flash together
  const style = { '--tint': tint, '--accent': accent, '--shine-delay': `${(label.length % 7) * 1.3}s` } as CSSProperties
  return (
    <section
      data-tile
      aria-label={label}
      onPointerMove={trackSpot}
      style={style}
      className={`tile glass spot relative overflow-hidden rounded-[24px] p-[18px] text-ink md:p-[22px] flex flex-col gap-3 ${span} ${className ?? ''}`}
    >
      <header className="relative flex min-h-7 items-center justify-between gap-3">
        <h2 className="m-0 shrink-0 text-[15px] font-semibold">{label}</h2>
        <div className="flex min-w-0 items-center gap-2">
          {aside && <span className="min-w-0 truncate font-mono text-xs text-ink-soft">{aside}</span>}
          {/* the round arrow that jumps to the app this tile comes from */}
          {open && (
            <AppLink to={open} hide label={`Open ${open.name}`} className="-my-2 -mr-2 grid size-11 place-items-center rounded-full text-ink-soft transition-colors hover:text-ink active:scale-95">
              <span className="grid size-7 place-items-center rounded-full border border-white/10 bg-white/[0.06]"><ArrowUpRight size={14} aria-hidden="true" /></span>
            </AppLink>
          )}
        </div>
      </header>
      {/* small note when the feed behind this tile has gone quiet */}
      {stale && <p className="relative -mt-2 m-0 font-mono text-[11px] text-gold">{stale}</p>}
      {children}
    </section>
  )
}
