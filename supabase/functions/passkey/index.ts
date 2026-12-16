// face id sign in: sets up a passkey on my phone, then trades a face id check for a sign in
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server'
import { isoBase64URL } from '@simplewebauthn/server/helpers'
import type { SupabaseClient } from '@supabase/supabase-js'
import { admin, CORS, env, json } from '../_shared/runtime.ts'
import { allowedOrigins, deviceLabel, isChallengeId, pickOrigin, readLoginTicket, signLoginTicket } from '../_shared/lib/passkey.ts'

// how long a login ticket stays good
const LOGIN_TTL_MS = 5 * 60 * 1000

// finds who's calling from their sign in token, only my email gets through
async function owner(req: Request, db: SupabaseClient) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data } = await db.auth.getUser(token)
  const email = data.user?.email?.toLowerCase()
  if (!data.user || !email || !(await isOwner(db, email))) return null
  return { id: data.user.id, email }
}

// true when the email is the one allowed to use the dashboard
async function isOwner(db: SupabaseClient, email: string) {
  const { data } = await db.from('app_owner').select('email').eq('email', email).maybeSingle()
  return !!data
}

// pulls a challenge out and deletes it in one go, so each one only works once
async function takeChallenge(db: SupabaseClient, id: unknown, kind: 'register' | 'login') {
  if (!isChallengeId(id)) return null
  const { data } = await db
    .from('passkey_challenges')
    .delete()
    .eq('id', id)
    .eq('kind', kind)
    .gt('expires_at', new Date().toISOString())
    .select('challenge, user_id')
    .maybeSingle()
  return data as { challenge: string; user_id: string | null } | null
}

// saves a fresh challenge and hands back its id
async function saveChallenge(db: SupabaseClient, challenge: string, kind: 'register' | 'login', userId: string | null) {
  const { data, error } = await db.from('passkey_challenges').insert({ challenge, kind, user_id: userId }).select('id').single()
  if (error) throw new Error(error.message)
  return data.id as string
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'POST') return json({ ok: false }, 405)

  // only my site can ask, and the passkey is tied to its domain
  const site = pickOrigin(req.headers.get('origin'), allowedOrigins(env('SITE_URL'), Deno.env.get('PASSKEY_ALLOW_LOCALHOST') === '1'))
  if (!site) return json({ ok: false, message: 'Not allowed from here' }, 403)

  const db = admin()
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>

  // clears out challenges that were never used
  await db.from('passkey_challenges').delete().lt('expires_at', new Date().toISOString())

  try {
    switch (body.step) {
      // step 1 of setting up face id, signed in already
      case 'register-options': {
        const me = await owner(req, db)
        if (!me) return json({ ok: false, message: 'Sign in first' }, 401)
        const { data: keys } = await db.from('passkeys').select('id, transports').eq('user_id', me.id)
        const options = await generateRegistrationOptions({
          rpName: 'josh.hq',
          rpID: site.rpID,
          userName: me.email,
          userDisplayName: 'josh.hq',
          userID: new TextEncoder().encode(me.id),
          attestationType: 'none',
          // a device that already has one won't make a second
          excludeCredentials: (keys ?? []).map(k => ({ id: k.id, transports: k.transports ?? undefined })),
          authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        })
        const challengeId = await saveChallenge(db, options.challenge, 'register', me.id)
        return json({ ok: true, options, challengeId })
      }

      // step 2 of setting up face id, checks what the phone made and keeps the public key
      case 'register-verify': {
        const me = await owner(req, db)
        if (!me) return json({ ok: false, message: 'Sign in first' }, 401)
        const challenge = await takeChallenge(db, body.challengeId, 'register')
        if (!challenge || challenge.user_id !== me.id) return json({ ok: false, message: 'That took too long, try again' }, 400)
        const result = await verifyRegistrationResponse({
          // deno-lint-ignore no-explicit-any
          response: body.response as any,
          expectedChallenge: challenge.challenge,
          expectedOrigin: site.origin,
          expectedRPID: site.rpID,
          requireUserVerification: true,
        })
        if (!result.verified) return json({ ok: false, message: 'Face ID setup did not check out' }, 400)
        const { credential } = result.registrationInfo
        const { error } = await db.from('passkeys').insert({
          id: credential.id,
          user_id: me.id,
          public_key: isoBase64URL.fromBuffer(credential.publicKey),
          counter: credential.counter,
          transports: credential.transports ?? null,
          device: deviceLabel(body.device),
        })
        if (error) throw new Error(error.message)
        return json({ ok: true })
      }

      // step 1 of unlocking, signed out, gives the phone a challenge to sign
      case 'login-options': {
        // nothing is saved here, the challenge rides along in a signed ticket so strangers can't fill a table and lock me out
        const options = await generateAuthenticationOptions({ rpID: site.rpID, userVerification: 'required' })
        const challengeId = await signLoginTicket(options.challenge, Date.now() + LOGIN_TTL_MS, env('PASSKEY_TICKET_SECRET'))
        return json({ ok: true, options, challengeId })
      }

      // step 2 of unlocking, checks the face id signature and hands back a one time sign in token
      case 'login-verify': {
        const challenge = await readLoginTicket(body.challengeId, env('PASSKEY_TICKET_SECRET'))
        if (!challenge) return json({ ok: false, message: 'That took too long, try again' }, 400)
        // marks the ticket used, the unique challenge column turns away a second try with the same one
        const { error: used } = await db
          .from('passkey_challenges')
          .insert({ challenge: challenge.challenge, kind: 'login', expires_at: new Date(challenge.expiresAt).toISOString() })
        if (used) return json({ ok: false, message: 'That took too long, try again' }, 400)
        const response = body.response as { id?: unknown } | undefined
        if (typeof response?.id !== 'string') return json({ ok: false, message: 'Face ID did not check out' }, 401)
        const { data: key } = await db.from('passkeys').select('*').eq('id', response.id).maybeSingle()
        // same reply as a failed check below, so a stranger can't tell which credential ids exist
        if (!key) return json({ ok: false, message: 'Face ID did not check out' }, 401)
        // a check that throws gets the same reply as one that just fails, so the two can't be told apart
        const result = await verifyAuthenticationResponse({
          // deno-lint-ignore no-explicit-any
          response: body.response as any,
          expectedChallenge: challenge.challenge,
          expectedOrigin: site.origin,
          expectedRPID: site.rpID,
          credential: {
            id: key.id,
            publicKey: isoBase64URL.toBuffer(key.public_key),
            counter: Number(key.counter),
            transports: key.transports ?? undefined,
          },
          requireUserVerification: true,
        }).catch(() => null)
        if (!result?.verified) return json({ ok: false, message: 'Face ID did not check out' }, 401)
        await db
          .from('passkeys')
          .update({ counter: result.authenticationInfo.newCounter, last_used_at: new Date().toISOString() })
          .eq('id', key.id)

        // makes a one time sign in token for my account, nothing gets emailed
        const { data: user } = await db.auth.admin.getUserById(key.user_id)
        const email = user.user?.email?.toLowerCase()
        if (!email || !(await isOwner(db, email))) return json({ ok: false, message: 'Not allowed' }, 403)
        const { data: link, error } = await db.auth.admin.generateLink({ type: 'magiclink', email })
        if (error || !link.properties?.hashed_token) throw new Error(error?.message ?? 'no sign in token')
        return json({ ok: true, tokenHash: link.properties.hashed_token })
      }

      default:
        return json({ ok: false, message: 'Unknown step' }, 400)
    }
  } catch (err) {
    // the details go to the logs, the page just hears it failed
    console.error('passkey', err instanceof Error ? err.message : err)
    return json({ ok: false, message: 'Face ID check failed, try again' }, 400)
  }
})
