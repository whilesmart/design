/* Workspace browser push worker. Each app serves it from its own origin at /push-sw.js. */
const params = new URL(self.location.href).searchParams
let apps = {}
try { apps = JSON.parse(params.get('apps') || '{}') } catch { apps = {} }

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

// FCM delivers the message it was sent as JSON: {notification: {title, body}, data: {...}}.
self.addEventListener('push', event => {
  let message = {}
  try { message = event.data ? event.data.json() : {} } catch { message = {} }
  const notification = message.notification || {}
  const data = message.data || {}
  event.waitUntil(self.registration.showNotification(notification.title || 'Workspace', {
    body: notification.body || '',
    tag: data.notification_id || undefined,
    data: { source: data.source || '', path: data.path || '' }
  }))
})

function target(data) {
  const home = typeof apps[data.source] === 'string' ? apps[data.source] : self.location.origin
  const path = typeof data.path === 'string' && data.path.startsWith('/') && !data.path.startsWith('//') ? data.path : '/'
  const url = new URL(path, home.replace(/\/$/, '') + '/')
  const known = [self.location.origin, ...Object.values(apps).map(value => { try { return new URL(value).origin } catch { return '' } })]
  return known.includes(url.origin) ? url : new URL('/', self.location.origin)
}

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = target(event.notification.data || {})
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = windows.find(client => new URL(client.url).origin === url.origin)
    if (open) {
      const focused = (await open.focus().catch(() => null)) || open
      try { if (open.url !== url.href) await focused.navigate(url.href); return } catch { /* not controlled by this worker */ }
      focused.postMessage({ type: 'desk.push.open', url: url.href })
      return
    }
    await self.clients.openWindow(url.href)
  })())
})
