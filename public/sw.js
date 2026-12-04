// service worker: shows push alerts and opens the right page when one is tapped

// takes over right away after an update
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

// shows an alert sent from the server
self.addEventListener('push', event => {
  let data = { title: 'josh.hq', body: '', url: '/' }
  try {
    data = { ...data, ...event.data.json() }
  } catch {
    // a push with no json still shows something
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: data.url },
    }),
  )
})

// tapping an alert focuses the open dashboard or opens a new one on the right page
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const open = list.find(c => c.url.startsWith(self.location.origin))
      if (open) {
        open.navigate(url)
        return open.focus()
      }
      return self.clients.openWindow(url)
    }),
  )
})
