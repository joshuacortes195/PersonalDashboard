// helpers every edge function shares: the admin database client, secrets, cron checks and replies
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// reads a secret and stops with a clear message when it's missing
export function env(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing secret ${name}`)
  return value
}

// reads a secret that's allowed to be missing
export const maybeEnv = (name: string) => Deno.env.get(name) || null

// a database client with the service key, it skips row level security so only functions get it
export function admin(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })
}

// compares two strings without leaking how much of them matched or how long they are
function sameText(a: string, b: string) {
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  // anything longer than this can't be a real secret, so it's turned away up front
  const size = 512
  if (x.length > size || y.length > size) return false
  // always walks the same 512 bytes, padding the shorter one with zeros, so the timing doesn't show the length
  let diff = x.length ^ y.length
  for (let i = 0; i < size; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

// true when the request carries the given secret as a bearer token
export function hasSecret(req: Request, secret: string) {
  return sameText(req.headers.get('authorization') ?? '', `Bearer ${secret}`)
}

// headers that let my site call the functions from the browser, no allow origin at all when SITE_URL isn't set
const site = Deno.env.get('SITE_URL')
export const CORS: Record<string, string> = {
  ...(site ? { 'Access-Control-Allow-Origin': site } : {}),
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

// a json reply
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// fetches json and throws a readable error on a bad status
export async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(25_000) })
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`)
  return (await res.json()) as T
}

// saves how a sync went so the page can show it
export async function recordStatus(db: SupabaseClient, source: string, ok: boolean, message: string | null) {
  await db.from('sync_status').upsert({ source, ok, message: message?.slice(0, 300) ?? null, ran_at: new Date().toISOString() })
}

// wraps a scheduled sync: checks the cron secret, runs it, logs the result, never leaks error details
export function cronJob(source: string, run: (db: SupabaseClient, body: Record<string, unknown>) => Promise<string>) {
  Deno.serve(async req => {
    if (!hasSecret(req, env('CRON_SECRET'))) return json({ ok: false }, 401)
    const db = admin()
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
    try {
      const message = await run(db, body)
      await recordStatus(db, source, true, message)
      return json({ ok: true, message })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'failed'
      console.error(source, message)
      await recordStatus(db, source, false, message)
      // the real reason stays in the logs and the sync strip, the caller just hears it failed
      return json({ ok: false }, 500)
    }
  })
}

// checks the caller is signed in as me, for functions the page calls
export async function requireOwner(req: Request, db: SupabaseClient) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data } = await db.auth.getUser(token)
  const email = data.user?.email?.toLowerCase()
  if (!email) return false
  const { data: owner } = await db.from('app_owner').select('email').eq('email', email).maybeSingle()
  return !!owner
}
