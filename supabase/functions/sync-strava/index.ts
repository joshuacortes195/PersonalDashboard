// pulls my last 30 days of strava activities every hour
import { cronJob, env, getJson } from '../_shared/runtime.ts'
import { activityRow, type StravaActivity } from '../_shared/lib/strava.ts'

cronJob('strava', async db => {
  // strava's refresh token can change on every refresh, so the newest one lives in the database
  const { data: saved } = await db.from('oauth_tokens').select('refresh_token').eq('provider', 'strava').maybeSingle()
  const refresh = saved?.refresh_token ?? env('STRAVA_REFRESH_TOKEN')

  const token = await getJson<{ access_token: string; refresh_token: string; expires_at: number }>('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: env('STRAVA_CLIENT_ID'), client_secret: env('STRAVA_CLIENT_SECRET'), grant_type: 'refresh_token', refresh_token: refresh }),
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
