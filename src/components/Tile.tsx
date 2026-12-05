import type { ReactNode } from 'react'

// the color each tile can be, dark glass or one of the bold fills
export type Tone = 'glass' | 'gold' | 'blue' | 'violet' | 'coral' | 'teal'

const tones: Record<Tone, string> = {
  glass: 'spot bg-card text-ink border border-glass-edge',
  gold: 'bg-gold text-on-gold',
  blue: 'bg-blue text-on-blue',
  violet: 'bg-violet text-white',
  coral: 'bg-coral text-on-coral',
  teal: 'bg-teal text-on-teal',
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

// moves the spotlight on a glass tile to wherever the mouse is
function trackSpot(e: React.PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - box.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - box.top}px`)
}

// one box on the bento grid, with a title row on top
export default function Tile({ tone = 'glass', cols = 1, rows = 1, half = false, label, aside, className, children }: Props) {
  // the phone grid has two columns, most tiles take both and half tiles share a row
  const span = `${half ? 'col-span-1' : 'col-span-2'} ${cols === 2 ? 'md:col-span-2' : 'md:col-span-1'} ${rows === 2 ? 'md:row-span-2' : ''}`
  return (
    <section
      data-tile
      aria-label={label}
      onPointerMove={tone === 'glass' ? trackSpot : undefined}
      className={`tile relative overflow-hidden rounded-[22px] p-[18px] md:p-[22px] flex flex-col gap-3 ${tones[tone]} ${span} ${className ?? ''}`}
    >
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="m-0 text-[15px] font-semibold">{label}</h2>
        {aside && <span className="font-mono text-xs opacity-80">{aside}</span>}
      </header>
      {children}
    </section>
  )
}
