import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ScanFace } from 'lucide-react'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { faceIdReady, faceIdSupported, getUnlockOptions, unlockWithFaceId } from '../lib/passkey'

type UnlockOptions = Awaited<ReturnType<typeof getUnlockOptions>>

// face id starts by itself only once per open of the app, so signing out doesn't pop it right back up
let triedOnOpen = false

// the lock screen, face id first, with the password and an email link as backups
export default function Login({ db }: { db: SupabaseClient }) {
  const root = useRef<HTMLDivElement>(null)
  const canFaceId = faceIdSupported()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(!canFaceId || !faceIdReady())
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error' | 'needEmail'>('idle')
  const [faceError, setFaceError] = useState<string | null>(null)
  const [ready, setReady] = useState<UnlockOptions | null>(null)

  // the card rises out of a blur like the tiles do
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from('[data-rise]', { y: 18, opacity: 0, filter: 'blur(8px)', duration: 0.8, ease: EASE, stagger: 0.08 })
  }, { scope: root })

  // fetches a fresh challenge so face id can start the moment the button is tapped
  const prepare = useCallback(() => {
    getUnlockOptions(db).then(setReady, err => setFaceError(err instanceof Error ? err.message : String(err)))
  }, [db])

  // gets a challenge as soon as the lock screen shows
  useEffect(() => {
    if (canFaceId) prepare()
  }, [canFaceId, prepare])

  // starts face id by itself when the app opens, if the iphone blocks that without a tap the button is still there
  useEffect(() => {
    if (!ready || triedOnOpen || !faceIdReady() || document.visibilityState !== 'visible') return
    triedOnOpen = true
    unlockWithFaceId(db, ready).then(problem => {
      if (!problem) return
      // a quiet fallback, no error shown since the phone may just want a tap first
      setReady(null)
      prepare()
    })
  }, [db, ready, prepare])

  // the face id button, signs in when the server agrees it's my face
  async function unlock() {
    if (!ready) return
    setFaceError(null)
    const problem = await unlockWithFaceId(db, ready)
    if (problem) {
      // the old challenge is used up, so it grabs a new one for the next tap
      setFaceError(problem)
      setReady(null)
      prepare()
    }
  }

  // signs in with the password, then face id can be set up from the menu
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
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-[22px] border border-glass-edge bg-card p-7">
        <div data-rise className="text-[22px] font-bold">
          josh<span className="text-gold">.</span>hq
        </div>

        {/* the main way in, one tap then face id */}
        {canFaceId && (
          <div data-rise className="flex flex-col gap-2">
            <button
              type="button"
              onClick={unlock}
              disabled={!ready}
              className="flex min-h-14 items-center justify-center gap-2.5 rounded-[12px] bg-gold text-base font-semibold text-on-gold transition-transform active:scale-[0.97] disabled:opacity-60"
            >
              <ScanFace size={22} strokeWidth={1.8} aria-hidden="true" />
              {ready ? 'Unlock with Face ID' : 'Getting ready…'}
            </button>
            <p className="m-0 min-h-5 text-sm text-ink-soft" role="status">
              {faceError ?? (!faceIdReady() && 'First time? Sign in with your password below, then tap Face ID in the menu.')}
            </p>
            {!showPassword && (
              <button type="button" onClick={() => setShowPassword(true)} className="min-h-11 text-sm text-ink-soft underline-offset-4 hover:underline">
                Use password instead
              </button>
            )}
          </div>
        )}

        {/* the password backup, username and current-password let the iphone fill it in */}
        {showPassword && (
          <form onSubmit={signIn} className="flex flex-col gap-4">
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
            <button
              data-rise
              type="submit"
              disabled={state === 'busy'}
              className={`min-h-11 rounded-[10px] font-semibold transition-transform active:scale-[0.97] disabled:opacity-60 ${canFaceId ? 'border border-glass-edge text-ink' : 'bg-gold text-on-gold'}`}
            >
              {state === 'busy' ? 'Signing in…' : 'Sign in with password'}
            </button>
            {/* the old email link, only for when the password is gone */}
            <button data-rise type="button" onClick={sendLink} disabled={state === 'busy'} className="min-h-11 text-sm text-ink-soft underline-offset-4 hover:underline disabled:opacity-60">
              Email me a sign in link instead
            </button>
            <p data-rise className="m-0 min-h-5 text-sm text-ink-soft" role="status">
              {state === 'sent' && 'Check your inbox for the link.'}
              {state === 'error' && 'That didn’t work, check the email and password.'}
              {state === 'needEmail' && 'Type your email first.'}
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
