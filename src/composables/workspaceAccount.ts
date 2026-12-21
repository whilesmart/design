import { apiUrl } from './useAppUrls'

export interface WorkspaceOwner { owner_type: string; owner_id: string; name: string; scope?: { managed?: boolean; role?: string; privileges?: string[] } }
export interface OwnerRef { owner_type: string; owner_id: string }
export interface WorkspaceSession {
  user: { id: string; email: string; first_name: string; last_name: string; avatar?: string }
  owners?: WorkspaceOwner[]
  current_owner?: OwnerRef
}
export type ThemeChoice = 'system' | 'light' | 'dark'
export interface Appearance { theme: ThemeChoice; apps: Record<string, ThemeChoice> }
export interface SavedAppearance extends Appearance { saved: boolean }
export interface WebPushFirebase { apiKey: string; authDomain?: string; projectId: string; messagingSenderId: string; appId: string; vapidKey: string }
export interface PushConfig { web: { enabled: boolean; firebase?: WebPushFirebase } }
export interface DeviceInstallation { id: string; app: string; installation_id: string; platform: 'web' | 'mobile' | 'desktop' }
export interface OrganizationProfile { name?: string; brand?: import('./useOrganizationBrand').OrganizationBrand }

export class WorkspaceRequestError extends Error {
  constructor(readonly status: number) {
    super(`Workspace answered ${status}`)
    this.name = 'WorkspaceRequestError'
  }
}

export const themeChoices: readonly ThemeChoice[] = ['system', 'light', 'dark']

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return typeof value === 'string' && (themeChoices as readonly string[]).includes(value)
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0

function isSavedAppearance(value: unknown): value is SavedAppearance {
  return isRecord(value) && isThemeChoice(value.theme) && typeof value.saved === 'boolean'
    && isRecord(value.apps) && Object.values(value.apps).every(isThemeChoice)
}

function isSession(value: unknown): value is WorkspaceSession {
  return isRecord(value) && isRecord(value.user) && typeof value.user.id === 'string' && typeof value.user.email === 'string'
    && typeof value.user.first_name === 'string' && typeof value.user.last_name === 'string'
}

function isPushConfig(value: unknown): value is PushConfig {
  if (!isRecord(value) || !isRecord(value.web) || typeof value.web.enabled !== 'boolean') return false
  if (!value.web.enabled) return true
  const firebase = value.web.firebase
  return isRecord(firebase) && ['apiKey', 'projectId', 'messagingSenderId', 'appId', 'vapidKey'].every(key => isText(firebase[key]))
}

const isInstallation = (value: unknown): value is DeviceInstallation =>
  isRecord(value) && isText(value.id) && isText(value.app) && isText(value.installation_id) && isText(value.platform)

function contract<T>(value: unknown, check: (value: unknown) => value is T): T {
  if (!check(value)) throw new WorkspaceRequestError(502)
  return value
}

export interface WorkspaceAccountClient {
  session(): Promise<WorkspaceSession>
  selectWorkspace(owner: OwnerRef): Promise<unknown>
  organizationBrand(id: string): Promise<OrganizationProfile | null>
  appearance(): Promise<SavedAppearance>
  setAppearance(value: Appearance): Promise<SavedAppearance>
  language(): Promise<{ language: string | null }>
  setLanguage(language: string): Promise<{ language: string | null }>
  pushConfig(): Promise<PushConfig>
  registerDevice(input: { app: string; installation_id: string; platform: 'web' }): Promise<DeviceInstallation>
  subscribePush(id: string, token: string): Promise<void>
  unsubscribePush(id: string): Promise<void>
  removeDevice(id: string): Promise<void>
}

// The Workspace account API, reached with the browser's Workspace session cookie. A failed call
// rejects with WorkspaceRequestError (or the network error); callers in the shell treat any failure as
// "not available here" and keep working without it.
export function createWorkspaceAccount(base: () => string = () => apiUrl('accounts'), fetcher: () => typeof fetch = () => fetch): WorkspaceAccountClient {
  let renewing: Promise<string | undefined> | undefined

  async function send(method: string, path: string, body?: unknown, token?: string): Promise<Response> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`
    return fetcher()(`${base()}${path}`, { method, credentials: 'include', cache: 'no-store', headers, body: body === undefined ? undefined : JSON.stringify(body) })
  }

  function renew(): Promise<string | undefined> {
    renewing ??= send('POST', '/auth/refresh')
      .then(async response => {
        if (!response.ok) throw new WorkspaceRequestError(response.status)
        const data: unknown = await response.json().catch(() => undefined)
        return isRecord(data) && typeof data.access_token === 'string' ? data.access_token : undefined
      })
      .finally(() => { renewing = undefined })
    return renewing
  }

  async function call(method: string, path: string, body?: unknown): Promise<unknown> {
    let response = await send(method, path, body)
    if (response.status === 401) response = await send(method, path, body, await renew())
    if (!response.ok) throw new WorkspaceRequestError(response.status)
    if (response.status === 204) return undefined
    return response.json().catch(() => undefined)
  }

  return {
    session: async () => contract(await call('GET', '/auth/me'), isSession),
    selectWorkspace: owner => call('PUT', '/auth/workspace', { owner_type: owner.owner_type, owner_id: owner.owner_id }),
    organizationBrand: async id => (await call('GET', `/auth/organizations/${encodeURIComponent(id)}/brand`) ?? null) as OrganizationProfile | null,
    appearance: async () => contract(await call('GET', '/auth/appearance'), isSavedAppearance),
    setAppearance: async value => contract(await call('PUT', '/auth/appearance', { theme: value.theme, apps: value.apps }), isSavedAppearance),
    language: async () => {
      const data = await call('GET', '/auth/language')
      if (!isRecord(data) || !(data.language === null || (typeof data.language === 'string' && /^[a-z]{2}$/.test(data.language)))) throw new WorkspaceRequestError(502)
      return { language: data.language }
    },
    setLanguage: async language => {
      const data = await call('PUT', '/auth/language', { language })
      if (!isRecord(data) || data.language !== language) throw new WorkspaceRequestError(502)
      return { language }
    },
    pushConfig: async () => contract(await call('GET', '/auth/push-config'), isPushConfig),
    registerDevice: async input => contract(await call('POST', '/auth/devices', input), isInstallation),
    subscribePush: async (id, token) => { await call('POST', `/auth/devices/${encodeURIComponent(id)}/push-subscriptions`, { token, type: 'token' }) },
    unsubscribePush: async id => { await call('DELETE', `/auth/devices/${encodeURIComponent(id)}/push-subscriptions`) },
    removeDevice: async id => { await call('DELETE', `/auth/devices/${encodeURIComponent(id)}`) }
  }
}

const logoutHooks = new Set<() => Promise<unknown>>()

// beforeLogout runs the hook while the session still holds, so it can remove what this browser registered.
export function beforeLogout(hook: () => Promise<unknown>): () => void {
  logoutHooks.add(hook)
  return () => { logoutHooks.delete(hook) }
}

export async function runLogoutHooks(): Promise<void> {
  await Promise.all([...logoutHooks].map(hook => hook().catch(() => undefined)))
}

export const WORKSPACE_COOKIE = 'desk_workspace'

export const ownerKey = (owner: OwnerRef) => `${owner.owner_type}:${owner.owner_id}`

export function parseOwnerKey(value: string | undefined | null): OwnerRef | undefined {
  if (!value) return undefined
  const at = value.indexOf(':')
  if (at <= 0 || at === value.length - 1) return undefined
  return { owner_type: value.slice(0, at), owner_id: value.slice(at + 1) }
}

export function readWorkspaceHint(cookie: string = typeof document === 'undefined' ? '' : document.cookie): OwnerRef | undefined {
  const entry = cookie.split('; ').find(part => part.startsWith(`${WORKSPACE_COOKIE}=`))
  return parseOwnerKey(entry ? decodeURIComponent(entry.slice(WORKSPACE_COOKIE.length + 1)) : undefined)
}

export function resolveCurrentOwner(owners: WorkspaceOwner[], options: { current?: OwnerRef; hint?: OwnerRef; requested?: OwnerRef; userId?: string } = {}): WorkspaceOwner | undefined {
  const find = (ref?: OwnerRef) => ref ? owners.find(owner => owner.owner_type === ref.owner_type && owner.owner_id === ref.owner_id) : undefined
  return find(options.requested)
    ?? find(options.current)
    ?? find(options.hint)
    ?? owners.find(owner => owner.owner_type !== 'user')
    ?? owners.find(owner => owner.owner_type === 'user' && (!options.userId || owner.owner_id === options.userId))
    ?? owners[0]
}

export function sharedCookieDomain(hostname: string): string | undefined {
  const labels = hostname.split('.')
  if (labels.length < 3 || labels.every(label => /^\d+$/.test(label))) return undefined
  return `.${labels.slice(-2).join('.')}`
}
