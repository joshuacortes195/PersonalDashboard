import type { SupabaseClient } from '@supabase/supabase-js'
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from '@simplewebauthn/browser'
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser'

// remembers that this device has face id set up, so the lock screen leads with it
const FLAG = 'josh.hq:faceid'
export const faceIdReady = () => localStorage.getItem(FLAG) === 'on'
export const faceIdSupported = () => browserSupportsWebAuthn()

type Options<T> = { options: T; challengeId: string }

// calls the face id function and turns its error into a readable message
async function call<T>(db: SupabaseClient, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.functions.invoke('passkey', { body })
  if (error) {
    // the server's own message when it sent one, otherwise what the network said
    const context = (error as { context?: Response }).context
    const reply = context instanceof Response ? await context.json().catch(() => null) : null
    const status = context instanceof Response ? ` (${context.status})` : ''
    throw new Error((reply?.message ?? error.message ?? 'Face ID is not reachable right now') + status)
  }
  return data as T
}

// a friendlier message when the phone's own face id prompt is cancelled or fails
function explain(err: unknown): string {
  if (err instanceof Error && err.name === 'NotAllowedError') return 'Face ID was cancelled or timed out.'
  if (err instanceof Error && err.name === 'InvalidStateError') return 'This device already has Face ID set up.'
  return err instanceof Error ? err.message : String(err)
}

// gets the challenge ahead of time, the iphone only starts face id right after a tap
export const getUnlockOptions = (db: SupabaseClient) =>
  call<Options<PublicKeyCredentialRequestOptionsJSON>>(db, { step: 'login-options' })
export const getSetupOptions = (db: SupabaseClient) =>
  call<Options<PublicKeyCredentialCreationOptionsJSON>>(db, { step: 'register-options' })

// unlocks: face id signs the challenge, the server checks it and gives back a sign in token
export async function unlockWithFaceId(db: SupabaseClient, ready: Options<PublicKeyCredentialRequestOptionsJSON>): Promise<string | null> {
  try {
    const response = await startAuthentication({ optionsJSON: ready.options })
    const { tokenHash } = await call<{ tokenHash: string }>(db, { step: 'login-verify', challengeId: ready.challengeId, response })
    const { error } = await db.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' })
    if (error) return error.message
    localStorage.setItem(FLAG, 'on')
    return null
  } catch (err) {
    return explain(err)
  }
}

// sets up face id on this device, done once while signed in
export async function setUpFaceId(db: SupabaseClient, ready: Options<PublicKeyCredentialCreationOptionsJSON>): Promise<string> {
  try {
    const response = await startRegistration({ optionsJSON: ready.options })
    const device = /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Mac/.test(navigator.userAgent) ? 'Mac' : 'Browser'
    await call(db, { step: 'register-verify', challengeId: ready.challengeId, response, device })
    localStorage.setItem(FLAG, 'on')
    return 'Face ID is set up. Next time, tap Unlock with Face ID.'
  } catch (err) {
    return `Could not set up Face ID: ${explain(err)}`
  }
}
