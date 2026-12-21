// Keeps the app opening with no signal. Data calls go straight to the network; the app handles offline itself.
const CACHE = 'crew-portal-v1'

self.addEventListener('install', e => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('/', c)); return r })
      .catch(() => caches.match('/')))
    return
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)) } return r }).catch(() => hit)
    return hit || net
  }))
})

// Phone alerts: the text is generic on purpose; details stay behind the sign-in.
self.addEventListener('push', e => {
  const n = (() => { try { return e.data.json() } catch { return {} } })()
  e.waitUntil(self.registration.showNotification(n.title || 'Crew Portal', { body: n.body || 'You have a new alert.', icon: '/icon-192.png', badge: '/icon-192.png' }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('/')))
})
