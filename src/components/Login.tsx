import { useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'

// the sign in screen, it emails me a link instead of using a password
export default function Login({ db }: { db: SupabaseClient }) {
  const root = useRef<HTMLDivElement>(null)
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  // the card rises out of a blur like the tiles do
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from('[data-rise]', { y: 18, opacity: 0, filter: 'blur(8px)', duration: 0.8, ease: EASE, stagger: 0.08 })
  }, { scope: root })

  // sends the sign in link, new accounts can't be made from here
  async function send(e: React.FormEvent) {
    e.preventDefault()
    setState('sending')
    const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: window.location.origin } })
    setState(error ? 'error' : 'sent')
  }

  return (
    <div ref={root} className="flex min-h-screen items-center justify-center px-5">
      <form onSubmit={send} className="flex w-full max-w-sm flex-col gap-4 rounded-[22px] border border-glass-edge bg-card p-7">
        <div data-rise className="text-[22px] font-bold">
          josh<span className="text-gold">.</span>hq
        </div>
        <label data-rise className="flex flex-col gap-2 text-sm text-ink-soft">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="min-h-11 rounded-[10px] border border-glass-edge bg-paper px-3 text-ink"
          />
        </label>
        <button data-rise type="submit" disabled={state === 'sending'} className="min-h-11 rounded-[10px] bg-gold font-semibold text-on-gold transition-transform active:scale-[0.97] disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Email me a sign in link'}
        </button>
        <p data-rise className="m-0 min-h-5 text-sm text-ink-soft" role="status">
          {state === 'sent' && 'Check your inbox for the link.'}
          {state === 'error' && 'That email can’t sign in here.'}
        </p>
      </form>
    </div>
  )
}
