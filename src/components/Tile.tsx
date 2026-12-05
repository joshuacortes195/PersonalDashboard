import type { CSSProperties, ReactNode } from 'react'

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
export default function Tile({ tone = 'glass', cols = 1, rows = 1, half = false, label, aside, className, children }: Props) {
  // the phone grid has two columns, most tiles take both and half tiles share a row
  const span = `${half ? 'col-span-1' : 'col-span-2'} ${cols === 2 ? 'md:col-span-2' : 'md:col-span-1'} ${rows === 2 ? 'md:row-span-2' : ''}`
  const { tint, accent } = tones[tone]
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
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="m-0 text-[15px] font-semibold">{label}</h2>
        {aside && <span className="font-mono text-xs text-ink-soft">{aside}</span>}
      </header>
      {children}
    </section>
  )
}
