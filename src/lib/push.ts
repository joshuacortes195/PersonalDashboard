import type { SupabaseClient } from '@supabase/supabase-js'

// the public half of the push key pair, set in .env.local or vercel
const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

// true when this browser can do push at all (on iphone that means the app is added to the home screen)
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!VAPID

// turns the base64 key into the bytes the browser wants
function keyBytes(base64: string) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

// registers the service worker that shows alerts, done once when the page loads
export function registerWorker() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
}

// asks for permission, subscribes this device, and saves it so the server can send to it
export async function enablePush(db: SupabaseClient): Promise<string> {
  if (!pushSupported()) return 'Alerts need the app on your home screen (Share, Add to Home Screen).'
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return 'Alerts are blocked in this browser settings.'
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID!) }))
  const json = sub.toJSON()
  const { error } = await db.from('push_subscriptions').upsert({ endpoint: sub.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth })
  if (error) return 'Could not save this device.'
  // a test alert right away so i know it works
  await db.functions.invoke('push-test').catch(() => {})
  return 'Alerts are on for this device.'
}
