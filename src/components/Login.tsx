import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { X } from 'lucide-react'
import { gsap, useGSAP, reducedMotion, EASE } from '../lib/motion'
import { faceIdReady, faceIdSupported, getUnlockOptions, unlockWithFaceId } from '../lib/passkey'
import SplashStage, { type Ring } from './SplashStage'
import { FocusStage } from '../ui'

type UnlockOptions = Awaited<ReturnType<typeof getUnlockOptions>>

// face id starts by itself only once per open of the app, so signing out doesn't pop it right back up
let triedOnOpen = false

// the lock screen: just the logo, face id starts on its own, and a tap anywhere starts it if the phone wants a tap first.
// the password and email link sit behind "other ways to sign in"
export default function Login({ db }: { db: SupabaseClient }) {
  const root = useRef<HTMLDivElement>(null)
  const canFaceId = faceIdSupported() && faceIdReady()
  const [ready, setReady] = useState<UnlockOptions | null>(null)
  const [ring, setRing] = useState<Ring>('idle')
  const [status, setStatus] = useState<string>(canFaceId ? '' : 'Sign in once with your password, then turn on Face ID from the menu.')
  const [sheet, setSheet] = useState(!canFaceId)
  const busy = useRef(false)

  // the logo assembles letter by letter and the face ring fades up under it
  useGSAP(() => {
    if (reducedMotion()) return
    const tl = gsap.timeline()
    tl.from('[data-letter]', { yPercent: 70, opacity: 0, filter: 'blur(10px)', duration: 0.7, ease: EASE, stagger: 0.05 })
      .from('[data-dot]', { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(3)' }, '-=0.35')
      .from('[data-under]', { y: 16, opacity: 0, filter: 'blur(6px)', duration: 0.6, ease: EASE }, '-=0.3')
      .from('[data-more]', { opacity: 0, duration: 0.5 }, '-=0.2')
  }, { scope: root })

  // fetches a fresh challenge so face id can start the moment it's asked for
  const prepare = useCallback(
    () =>
      getUnlockOptions(db).catch(err => {
        setRing('error')
        setStatus(err instanceof Error ? err.message : String(err))
        return null
      }),
    [db],
  )

  // runs face id with a prepared challenge, quiet says whether a failure should stay silent
  const run = useCallback(
    async (opts: UnlockOptions, quiet: boolean) => {
      busy.current = true
      setReady(null)
      setRing('scanning')
      setStatus('Looking for you…')
      const problem = await unlockWithFaceId(db, opts)
      busy.current = false
      if (!problem) {
        setRing('done')
        setStatus('Welcome back')
        return
      }
      setRing(quiet ? 'idle' : 'error')
      setStatus(quiet ? 'Tap anywhere to unlock' : problem)
      // the challenge is used up either way, so it grabs a new one for the next try
      const next = await prepare()
      if (next) setReady(next)
    },
    [db, prepare],
  )

  // gets a challenge as soon as the lock screen shows, and on the first open of the app starts face id with it by itself.
  // if the phone wants a tap first it fails quietly and waits for one
  useEffect(() => {
    if (!canFaceId) return
    prepare().then(opts => {
      if (!opts) return
      if (!triedOnOpen && document.visibilityState === 'visible') {
        triedOnOpen = true
        run(opts, true)
      } else setReady(opts)
    })
  }, [canFaceId, prepare, run])

  // a tap anywhere on the logo screen starts face id straight away
  const tap = useCallback(() => {
    if (!canFaceId || sheet || busy.current) return
    if (!ready) {
      setStatus('One sec…')
      return
    }
    run(ready, false)
  }, [canFaceId, sheet, ready, run])

  return (
    <div ref={root}>
      <SplashStage ring={ring} status={status} onTap={canFaceId ? tap : undefined}>
        {/* the backup ways in, kept small at the bottom */}
        <button
          data-more
          type="button"
          onClick={e => {
            e.stopPropagation()
            setSheet(true)
          }}
          className="absolute bottom-[calc(env(safe-area-inset-bottom)+1.5rem)] min-h-11 px-4 text-sm text-ink-soft underline-offset-4 hover:underline"
        >
          Other ways to sign in
        </button>
      </SplashStage>
      {sheet && <PasswordSheet db={db} onClose={canFaceId ? () => setSheet(false) : undefined} />}
    </div>
  )
}

// the frosted sheet with the password form and the email link backup
function PasswordSheet({ db, onClose }: { db: SupabaseClient; onClose?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error' | 'needEmail'>('idle')

  // the sheet slides up from the bottom edge
  useGSAP(() => {
    if (reducedMotion()) return
    gsap.from(ref.current, { yPercent: 100, duration: 0.55, ease: EASE })
  }, { scope: ref })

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
    <div ref={ref} className="glass-bar fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-md flex-col gap-4 rounded-t-[28px] border border-b-0 border-white/10 px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-5">
      {/* dims and blurs the page behind the sheet, the sheet itself stays sharp */}
      <FocusStage target={null} active />
      <div className="flex items-center justify-between">
        <h2 className="m-0 text-base font-semibold">Sign in</h2>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Back to Face ID" className="grid size-11 place-items-center rounded-full text-ink-soft hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {/* username and current-password let the iphone fill it in */}
      <form onSubmit={signIn} className="flex flex-col gap-3">
        <input
          type="email"
          name="email"
          required
          autoComplete="username"
          placeholder="Email"
          aria-label="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="min-h-12 rounded-[14px] border border-white/10 bg-white/[0.05] px-4 text-ink placeholder:text-ink-soft"
        />
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          placeholder="Password"
          aria-label="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="min-h-12 rounded-[14px] border border-white/10 bg-white/[0.05] px-4 text-ink placeholder:text-ink-soft"
        />
        <button type="submit" disabled={state === 'busy'} className="min-h-12 rounded-[14px] bg-gold font-semibold text-on-gold transition-transform active:scale-[0.97] disabled:opacity-60">
          {state === 'busy' ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      {/* the old email link, only for when the password is gone */}
      <button type="button" onClick={sendLink} disabled={state === 'busy'} className="min-h-11 text-sm text-ink-soft underline-offset-4 hover:underline disabled:opacity-60">
        Email me a sign in link instead
      </button>
      <p className="m-0 min-h-5 text-center text-sm text-ink-soft" role="status">
        {state === 'sent' && 'Check your inbox for the link.'}
        {state === 'error' && 'That didn’t work, check the email and password.'}
        {state === 'needEmail' && 'Type your email first.'}
      </p>
    </div>
  )
}
