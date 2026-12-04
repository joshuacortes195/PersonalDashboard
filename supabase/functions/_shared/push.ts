// sends web push alerts to every phone and browser i've turned them on for
import * as webpush from 'web-push'
import type { SupabaseClient } from '@supabase/supabase-js'
import { env } from './runtime.ts'

export type Alert = { title: string; body: string; url?: string; tag?: string }

// sends one alert everywhere, and forgets devices that have been turned off or removed
export async function sendPush(db: SupabaseClient, alert: Alert) {
  webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))
  const { data: subs } = await db.from('push_subscriptions').select('endpoint, p256dh, auth')
  let sent = 0
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(alert), { TTL: 60 * 60 * 12 })
      sent++
    } catch (err) {
      // 404 and 410 mean the device unsubscribed, so drop it
      const code = (err as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
      else console.error('push failed', code)
    }
  }
  return sent
}
