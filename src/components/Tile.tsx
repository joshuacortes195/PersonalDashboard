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
export default function Tile({ tone = 'glass', cols = 1, rows = 1, label, aside, className, children }: Props) {
  const span = `${cols === 2 ? 'md:col-span-2' : ''} ${rows === 2 ? 'md:row-span-2' : ''}`
  return (
    <section
      data-tile
      aria-label={label}
      onPointerMove={tone === 'glass' ? trackSpot : undefined}
      className={`tile relative overflow-hidden rounded-[22px] p-[22px] flex flex-col gap-3 ${tones[tone]} ${span} ${className ?? ''}`}
    >
      <header className="relative flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-[15px] font-semibold">{label}</h2>
        {aside && <span className="font-mono text-xs opacity-80">{aside}</span>}
      </header>
      {children}
    </section>
  )
}
