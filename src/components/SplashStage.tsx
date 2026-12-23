import type { ReactNode } from 'react'
import { Check, ScanFace } from 'lucide-react'
import Rooms from './Rooms'
import Wordmark from './Wordmark'

export type Ring = 'idle' | 'scanning' | 'done' | 'error'

// the face id circle under the logo: a sweeping line while it looks, a gold check once it's me
function FaceRing({ state }: { state: Ring }) {
  const edge = state === 'error' ? 'border-coral/60' : state === 'done' ? 'border-gold/70' : 'border-white/15'
  return (
    <div data-ring className={`glass-bar relative grid size-[76px] place-items-center overflow-hidden rounded-full border ${edge} transition-colors duration-500`}>
      {state === 'done' ? (
        <Check data-check size={32} strokeWidth={2.2} className="text-gold" aria-hidden="true" />
      ) : (
        <ScanFace size={32} strokeWidth={1.6} className={state === 'error' ? 'text-coral' : 'text-ink'} aria-hidden="true" />
      )}
      {/* the light that sweeps over the face icon while face id is running */}
      {state === 'scanning' && (
        <span aria-hidden="true" className="face-scan pointer-events-none absolute inset-x-0 top-0 h-full bg-linear-to-b from-transparent via-gold/35 to-transparent" />
      )}
    </div>
  )
}

type Props = {
  ring: Ring
  status: ReactNode
  // tapping anywhere on the screen, used to start face id
  onTap?: () => void
  // just the logo and the floor, for when there was nothing to unlock
  bare?: boolean
  // anything pinned to the bottom, like the other sign in options
  children?: ReactNode
}

// the full screen logo stage shared by the lock screen and the reveal, so going from one to the other is seamless
export default function SplashStage({ ring, status, onTap, bare, children }: Props) {
  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6"
      onClick={onTap}
      role={onTap ? 'button' : undefined}
      aria-label={onTap ? 'Unlock with Face ID' : undefined}
      tabIndex={onTap ? 0 : undefined}
      onKeyDown={onTap ? e => (e.key === 'Enter' || e.key === ' ') && onTap() : undefined}
    >
      {/* headquarters after hours, the floor behind the logo with a few lights on */}
      <Rooms />
      <div data-logo className="relative">
        {/* the gold glow that breathes behind the logo */}
        <span aria-hidden="true" className="halo pointer-events-none absolute -inset-x-16 -inset-y-10 rounded-full bg-gold/20 blur-3xl" />
        <Wordmark className="relative text-[56px] leading-none md:text-[72px]" />
      </div>
      <div data-under className={`relative mt-12 flex flex-col items-center gap-4 ${bare ? 'invisible' : ''}`}>
        <FaceRing state={ring} />
        <p className="m-0 min-h-5 text-center text-sm text-ink-soft" role="status" aria-live="polite">{status}</p>
      </div>
      {children}
    </div>
  )
}
