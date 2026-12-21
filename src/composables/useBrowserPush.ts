import { reactive } from 'vue'
import { beforeLogout, sharedCookieDomain, type DeviceInstallation, type PushConfig, type WebPushFirebase } from './workspaceAccount'
import { appUrl, type WhileSmartApp } from './useAppUrls'

export interface BrowserPushClient {
  pushConfig(): Promise<PushConfig>
  registerDevice(input: { app: string; installation_id: string; platform: 'web' }): Promise<DeviceInstallation>
  subscribePush(id: string, token: string): Promise<void>
  unsubscribePush(id: string): Promise<void>
  removeDevice(id: string): Promise<void>
}

// A browser is one installation for every Workspace app. Each app runs on its own origin, so the installation ID and
// the registered device live in cookies shared across those origins: turning push off in one app turns it off in all,
// and the app that sent its token last owns the subscription.
export const INSTALLATION_COOKIE = 'desk_push_installation'
export const DEVICE_COOKIE = 'desk_push_device'
export const PUSH_APP = 'workspace'
// Not now on the shell's invitation pauses it for 14 days in this browser; the second Not now ends it.
export const INVITE_COOKIE = 'desk_push_invite'
export const INVITE_PAUSE = 14 * 24 * 60 * 60 * 1000
const FIREBASE_VERSION = '13.5.1'
const APPS: WhileSmartApp[] = ['accounts', 'assistant', 'calendar', 'chat', 'console', 'desk', 'files', 'forms', 'links', 'mail', 'meet', 'mindpad', 'moments', 'platform', 'tasks', 'workflows']

export type BrowserPushState = 'checking' | 'unsupported' | 'unconfigured' | 'blocked' | 'off' | 'on' | 'error'

interface Messaging { getToken(options: { vapidKey: string; serviceWorkerRegistration: ServiceWorkerRegistration }): Promise<string>; deleteToken(): Promise<boolean> }
export type FirebaseLoader = (config: WebPushFirebase) => Promise<Messaging>

const loadFirebase: FirebaseLoader = async (config) => {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`
  const [app, messaging] = await Promise.all([
    import(/* @vite-ignore */ `${base}/firebase-app.js`),
    import(/* @vite-ignore */ `${base}/firebase-messaging.js`)
  ])
  const { vapidKey: _unused, ...options } = config
  const instance = app.getApps().find((item: { name: string }) => item.name === 'desk-push') ?? app.initializeApp(options, 'desk-push')
  const handle = messaging.getMessaging(instance)
  return {
    getToken: (input) => messaging.getToken(handle, input),
    deleteToken: () => messaging.deleteToken(handle)
  }
}

function readCookie(name: string): string {
  if (typeof document === 'undefined') return ''
  const entry = document.cookie.split('; ').find(part => part.startsWith(`${name}=`))
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : ''
}

function writeCookie(name: string, value: string, maxAge: number) {
  const domain = sharedCookieDomain(location.hostname)
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}${domain ? `; domain=${domain}` : ''}`
}

// browserDeviceId is the device this browser registered for push, or empty when push is off here.
export const browserDeviceId = () => readCookie(DEVICE_COOKIE)

function installationId(fresh = false): string {
  let id = fresh ? '' : readCookie(INSTALLATION_COOKIE)
  if (!/^[A-Za-z0-9-]{8,128}$/.test(id)) {
    id = crypto.randomUUID()
    writeCookie(INSTALLATION_COOKIE, id, 60 * 60 * 24 * 400)
  }
  return id
}

// workerUrl carries the address of each app so a tapped notification opens the record in the app that sent it.
export function workerUrl(base = import.meta.env.BASE_URL || '/'): string {
  const apps: Record<string, string> = {}
  for (const app of APPS) { const url = appUrl(app); if (url) apps[app] = url }
  return `${base.replace(/\/?$/, '/')}push-sw.js?apps=${encodeURIComponent(JSON.stringify(apps))}`
}

let refreshed = false
let listening = false
// A tapped notification for a tab this worker does not control asks the page to go to the record instead.
function followTaps() {
  if (listening) return
  listening = true
  navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
    const url = typeof event.data?.url === 'string' ? new URL(event.data.url, location.href) : undefined
    if (event.data?.type === 'desk.push.open' && url?.origin === location.origin) location.assign(url.href)
  })
}
const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext

export function useBrowserPush(client: BrowserPushClient, options: { firebase?: FirebaseLoader } = {}) {
  const state = reactive({ status: 'checking' as BrowserPushState, busy: false, error: '' })
  let config: WebPushFirebase | undefined
  const firebase = options.firebase ?? loadFirebase

  async function token(): Promise<string> {
    const registration = await navigator.serviceWorker.register(workerUrl())
    const messaging = await firebase(config!)
    return messaging.getToken({ vapidKey: config!.vapidKey, serviceWorkerRegistration: registration })
  }

  async function register(value: string) {
    let device: DeviceInstallation
    try {
      device = await client.registerDevice({ app: PUSH_APP, installation_id: installationId(), platform: 'web' })
    } catch (cause) {
      if ((cause as { status?: number }).status !== 409) throw cause
      device = await client.registerDevice({ app: PUSH_APP, installation_id: installationId(true), platform: 'web' })
    }
    await client.subscribePush(device.id, value)
    writeCookie(DEVICE_COOKIE, device.id, 60 * 60 * 24 * 400)
    stopLogout?.()
    stopLogout = beforeLogout(() => forget(true))
  }

  let stopLogout: (() => void) | undefined

  // check reads the browser and server state. It never asks for permission; refresh sends the current token again so
  // a rotated token keeps working.
  async function check(refresh = true) {
    if (!supported()) { state.status = 'unsupported'; return }
    followTaps()
    try {
      const result = await client.pushConfig()
      config = result.web.enabled ? result.web.firebase : undefined
    } catch { state.status = 'error'; return }
    if (!config) { state.status = 'unconfigured'; return }
    if (Notification.permission === 'denied') { state.status = 'blocked'; return }
    const enabled = Notification.permission === 'granted' && !!browserDeviceId()
    state.status = enabled ? 'on' : 'off'
    if (enabled) {
      stopLogout?.()
      stopLogout = beforeLogout(() => forget(true))
      if (refresh && !refreshed) {
        refreshed = true
        try { await register(await token()) } catch { /* the saved subscription keeps working until it is rejected */ }
      }
    }
  }

  // enable must run from a click: browsers only show the permission prompt for a user action.
  async function enable() {
    if (!config || state.busy) return
    state.busy = true; state.error = ''
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') { state.status = permission === 'denied' ? 'blocked' : 'off'; return }
      await register(await token())
      state.status = 'on'
    } catch {
      state.error = 'Browser notifications could not be turned on. Try again.'
    } finally { state.busy = false }
  }

  async function forget(remove: boolean) {
    const id = browserDeviceId()
    writeCookie(DEVICE_COOKIE, '', 0)
    stopLogout?.(); stopLogout = undefined
    if (id) await (remove ? client.removeDevice(id) : client.unsubscribePush(id)).catch(() => undefined)
    if (config) await firebase(config).then(messaging => messaging.deleteToken()).catch(() => undefined)
  }

  async function disable() {
    if (state.busy) return
    state.busy = true; state.error = ''
    try { await forget(false); state.status = 'off' } finally { state.busy = false }
  }

  // remove deletes this browser's installation as well as its subscription, as signing out does.
  async function remove() {
    if (state.busy) return
    state.busy = true; state.error = ''
    try { await forget(true); if (state.status === 'on') state.status = 'off' } finally { state.busy = false }
  }

  return { state, check, enable, disable, remove }
}
