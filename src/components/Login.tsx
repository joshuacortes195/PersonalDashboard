import { useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'

// the sign in screen, email and password so the phone can fill them in with face id, with a link as a backup
export default function Login({ db }: { db: SupabaseClient }) {
  const root = useRef<HTMLDivElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error' | 'needEmail'>('idle')

  // the card rises out of a blur like the tiles do
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from('[data-rise]', { y: 18, opacity: 0, filter: 'blur(8px)', duration: 0.8, ease: EASE, stagger: 0.08 })
  }, { scope: root })

  // signs in right here in the app, the session is saved so it stays signed in after this
  async function signIn(e: React.FormEvent) {
    e.preventDefault()
    setState('busy')
    const { error } = await db.auth.signInWithPassword({ email, password })
    setState(error ? 'error' : 'idle')
  }

  // backup if the password is lost, emails a link (that one opens in safari)
  async function sendLink() {
    if (!email) return setState('needEmail')
    setState('busy')
    const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: window.location.origin } })
    setState(error ? 'error' : 'sent')
  }

  return (
    <div ref={root} className="flex min-h-screen items-center justify-center px-5">
      <form onSubmit={signIn} className="flex w-full max-w-sm flex-col gap-4 rounded-[22px] border border-glass-edge bg-card p-7">
        <div data-rise className="text-[22px] font-bold">
          josh<span className="text-gold">.</span>hq
        </div>
        {/* username and current-password tell the iphone to offer the saved login with face id */}
        <label data-rise className="flex flex-col gap-2 text-sm text-ink-soft">
          Email
          <input
            type="email"
            name="email"
            required
            autoComplete="username"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="min-h-11 rounded-[10px] border border-glass-edge bg-paper px-3 text-ink"
          />
        </label>
        <label data-rise className="flex flex-col gap-2 text-sm text-ink-soft">
          Password
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="min-h-11 rounded-[10px] border border-glass-edge bg-paper px-3 text-ink"
          />
        </label>
        <button data-rise type="submit" disabled={state === 'busy'} className="min-h-11 rounded-[10px] bg-gold font-semibold text-on-gold transition-transform active:scale-[0.97] disabled:opacity-60">
          {state === 'busy' ? 'Signing in…' : 'Sign in'}
        </button>
        {/* the old email link, only for when the password is gone */}
        <button data-rise type="button" onClick={sendLink} disabled={state === 'busy'} className="min-h-11 text-sm text-ink-soft underline-offset-4 hover:underline disabled:opacity-60">
          Email me a sign in link instead
        </button>
        <p data-rise className="m-0 min-h-5 text-sm text-ink-soft" role="status">
          {state === 'sent' && 'Check your inbox for the link.'}
          {state === 'error' && 'That email and password didn’t work.'}
          {state === 'needEmail' && 'Type your email first.'}
        </p>
      </form>
    </div>
  )
}
