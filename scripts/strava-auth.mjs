// one time helper to get a strava refresh token that can read my activities
// usage:
//   node scripts/strava-auth.mjs <client id>
//     prints a link, open it, approve, and copy the "code" from the page it sends you to
//   node scripts/strava-auth.mjs <client id> <client secret> <code>
//     trades that code for the refresh token to put in the supabase secrets

const [clientId, secret, code] = process.argv.slice(2)

if (!clientId) {
  console.log('usage: node scripts/strava-auth.mjs <client id> [client secret] [code]')
  process.exit(1)
}

// step one: the approval link, it sends you back to localhost which won't load, that's fine
if (!code) {
  const url = new URL('https://www.strava.com/oauth/authorize')
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: 'http://localhost/exchange_token',
    approval_prompt: 'force',
    scope: 'read,activity:read_all',
  }).toString()
  console.log('Open this, approve, then copy the code= part of the address it lands on:\n')
  console.log(url.toString())
  process.exit(0)
}

// step two: trade the code for tokens
const res = await fetch('https://www.strava.com/oauth/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ client_id: clientId, client_secret: secret, code, grant_type: 'authorization_code' }),
})
const body = await res.json()
if (!res.ok) {
  console.error('Strava said no:', body)
  process.exit(1)
}
console.log('STRAVA_REFRESH_TOKEN =', body.refresh_token)
