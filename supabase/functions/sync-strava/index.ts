// pulls my last 30 days of strava activities every hour
import { cronJob, env, getJson } from '../_shared/runtime.ts'
import { activityRow, type StravaActivity } from '../_shared/lib/strava.ts'

type StravaToken = { access_token: string; refresh_token: string; expires_at: number }

cronJob('strava', async (db, body) => {
  // first time setup sends the one time code from strava's approval page, every hourly run refreshes instead
  // the client secret only ever lives in the supabase secrets, so the code alone is useless to anyone else
  const code = typeof body.code === 'string' && /^[A-Za-z0-9]{10,100}$/.test(body.code) ? body.code : null
  let grant: Record<string, string>
  if (code) {
    grant = { grant_type: 'authorization_code', code }
  } else {
    // strava's refresh token can change on every refresh, so the newest one lives in the database
    const { data: saved } = await db.from('oauth_tokens').select('refresh_token').eq('provider', 'strava').maybeSingle()
    grant = { grant_type: 'refresh_token', refresh_token: saved?.refresh_token ?? env('STRAVA_REFRESH_TOKEN') }
  }

  const token = await getJson<StravaToken>('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: env('STRAVA_CLIENT_ID'), client_secret: env('STRAVA_CLIENT_SECRET'), ...grant }),
  })
  await db.from('oauth_tokens').upsert({
    provider: 'strava',
    refresh_token: token.refresh_token,
    access_token: token.access_token,
    expires_at: new Date(token.expires_at * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  })

  const after = Math.floor((Date.now() - 30 * 86400_000) / 1000)
  const list = await getJson<StravaActivity[]>(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100`, {
    headers: { Authorization: `Bearer ${token.access_token}` },
  })
  if (list.length) await db.from('activities').upsert(list.map(activityRow))
  return `${list.length} activities`
})
