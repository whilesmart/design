import { computed, reactive, readonly } from 'vue'
import { isThemeChoice, sharedCookieDomain, type Appearance, type SavedAppearance, type ThemeChoice } from './workspaceAccount'

export const APPEARANCE_COOKIE = 'desk_appearance'
export const APPEARANCE_APP_KEY = 'desk-appearance-app'

export interface AppDefaultTheme {
  theme: 'light' | 'dark'
  pages: string[]
  except_pages?: string[]
  label: string
}

const appDefaultThemes: Record<string, AppDefaultTheme> = {
  meet: {
    theme: 'dark',
    pages: ['/meet/:room', '/meet/:room/guest'],
    except_pages: ['/meet/upcoming', '/meet/past', '/meet/recordings', '/meet/rooms', '/meet/settings'],
    label: 'calls and pre-join screen'
  }
}

export function matchesDefaultPages(preset: AppDefaultTheme | undefined, path: string): boolean {
  if (!preset?.pages) return false
  const clean = (value: string) => String(value || '').replace(/\/+$/, '') || '/'
  const target = clean(path)
  if ((preset.except_pages ?? []).some(page => clean(page) === target)) return false
  const parts = target.split('/')
  return preset.pages.some(page => {
    const pattern = clean(page).split('/')
    return pattern.length === parts.length && pattern.every((segment, index) => segment.startsWith(':') ? parts[index] !== '' : segment === parts[index])
  })
}

export type ResolvedTheme = 'light' | 'dark'
export type AppearanceScope = 'all' | 'app'

export interface AppearanceClient {
  appearance(): Promise<SavedAppearance>
  setAppearance(value: Appearance): Promise<SavedAppearance>
}

export const defaultAppearance = (): Appearance => ({ theme: 'system', apps: {} })

export function normalizeAppearance(value: unknown): Appearance {
  const result = defaultAppearance()
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result
  const row = value as Record<string, unknown>
  if (isThemeChoice(row.theme)) result.theme = row.theme
  if (row.apps && typeof row.apps === 'object' && !Array.isArray(row.apps)) {
    for (const [app, theme] of Object.entries(row.apps)) if (isThemeChoice(theme)) result.apps[app] = theme
  }
  return result
}

export function choiceFor(appearance: Appearance, app?: string): ThemeChoice {
  return (app && appearance.apps[app]) || appearance.theme
}

export function appDefaultTheme(app?: string): AppDefaultTheme | undefined {
  return app && Object.prototype.hasOwnProperty.call(appDefaultThemes, app) ? appDefaultThemes[app] : undefined
}

export function onDefaultPage(app: string | undefined, path: string): boolean {
  return matchesDefaultPages(appDefaultTheme(app), path)
}

export function effectiveChoice(appearance: Appearance, app?: string, path = ''): ThemeChoice {
  const own = app ? appearance.apps[app] : undefined
  if (own) return own
  const preset = appDefaultTheme(app)
  return preset && onDefaultPage(app, path) ? preset.theme : appearance.theme
}

export function resolveTheme(choice: ThemeChoice, systemDark: boolean): ResolvedTheme {
  return choice === 'dark' || (choice === 'system' && systemDark) ? 'dark' : 'light'
}

export function readAppearanceCookie(cookie: string = typeof document === 'undefined' ? '' : document.cookie): Appearance {
  const entry = cookie.split(/;\s*/).find(part => part.startsWith(`${APPEARANCE_COOKIE}=`))
  if (!entry) return defaultAppearance()
  try { return normalizeAppearance(JSON.parse(decodeURIComponent(entry.slice(APPEARANCE_COOKIE.length + 1)))) }
  catch { return defaultAppearance() }
}

function writeAppearanceCookie(value: Appearance): void {
  if (typeof document === 'undefined') return
  const domain = sharedCookieDomain(location.hostname)
  document.cookie = `${APPEARANCE_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; path=/; max-age=31536000; SameSite=Lax${domain ? `; domain=${domain}` : ''}`
}

export function applyTheme(theme: ResolvedTheme, root: HTMLElement | undefined = typeof document === 'undefined' ? undefined : document.documentElement): void {
  if (!root) return
  if (root.getAttribute('data-theme') !== theme) root.setAttribute('data-theme', theme)
  root.style.colorScheme = theme
  root.classList.toggle('dark', theme === 'dark')
}

const same = (a: Appearance, b: Appearance) => JSON.stringify(normalizeAppearance(a)) === JSON.stringify(normalizeAppearance(b))

const state = reactive({
  appearance: defaultAppearance(),
  app: undefined as string | undefined,
  path: '',
  systemDark: false,
  signedIn: false,
  saving: false,
  error: ''
})
let started = false
let client: AppearanceClient | undefined
let connecting: Promise<void> | undefined
let generation = 0
let channel: BroadcastChannel | undefined
let saveQueue: Promise<void> = Promise.resolve()
let connected = false
let pending: Array<(value: Appearance) => void> = []

const choice = computed(() => choiceFor(state.appearance, state.app))
const theme = computed(() => resolveTheme(effectiveChoice(state.appearance, state.app, state.path), state.systemDark))
const appDefault = computed(() => !state.app || state.appearance.apps[state.app] ? undefined : appDefaultTheme(state.app))

function render(): void {
  applyTheme(theme.value)
}

function adopt(value: Appearance, announce: boolean): void {
  const next = normalizeAppearance(value)
  const changed = !same(next, state.appearance)
  state.appearance = next
  writeAppearanceCookie(next)
  render()
  if (announce && changed) channel?.postMessage({ appearance: next })
}

function refreshFromCookie(): void {
  const cached = readAppearanceCookie()
  if (!same(cached, state.appearance)) {
    state.appearance = cached
    render()
  }
}

function start(): void {
  if (started || typeof window === 'undefined') return
  started = true
  state.appearance = readAppearanceCookie()
  state.path = window.location.pathname
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : undefined
  state.systemDark = Boolean(media?.matches)
  media?.addEventListener?.('change', event => { state.systemDark = event.matches; render() })
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('desk-appearance')
    channel.onmessage = event => {
      if (!event.data?.appearance) return
      state.appearance = normalizeAppearance(event.data.appearance)
      render()
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshFromCookie() })
  window.addEventListener('focus', refreshFromCookie)
  render()
}

function rememberApp(app: string): void {
  try { localStorage.setItem(APPEARANCE_APP_KEY, app) } catch { return }
}

function persist(): Promise<void> {
  if (!client || !connected) return Promise.resolve()
  const target = client
  state.saving = true
  saveQueue = saveQueue.then(async () => {
    try {
      await target.setAppearance(normalizeAppearance(state.appearance))
      state.error = ''
    } catch {
      state.error = 'Your choice is kept on this device but is not saved to your account yet.'
    }
  }).finally(() => { state.saving = false })
  return saveQueue
}

function change(edit: (value: Appearance) => void): Promise<void> {
  start()
  if (!connected) pending.push(edit)
  const next = normalizeAppearance(state.appearance)
  edit(next)
  adopt(next, true)
  if (!connected && client && !connecting) return connect(client)
  return persist()
}

function setApp(app: string | undefined): void {
  start()
  state.app = app || undefined
  if (app) rememberApp(app)
  render()
}

function setPath(path: string): void {
  start()
  state.path = path
  render()
}

function setTheme(value: ThemeChoice, scope: AppearanceScope = 'all', app: string | undefined = state.app): Promise<void> {
  return change(next => {
    if (scope === 'app' && app) next.apps[app] = value
    else {
      next.theme = value
      if (app) delete next.apps[app]
    }
  })
}

function clearApp(app: string): Promise<void> {
  return change(next => { delete next.apps[app] })
}

function connect(source: AppearanceClient): Promise<void> {
  start()
  if (connecting && client === source) return connecting
  const ticket = ++generation
  client = source
  connected = false
  state.signedIn = true
  const current = () => ticket === generation
  const request: Promise<void> = source.appearance().then(async remote => {
    if (!current()) return
    const base = remote.saved ? normalizeAppearance(remote) : normalizeAppearance(state.appearance)
    const edits = pending
    pending = []
    if (remote.saved) for (const edit of edits) edit(base)
    connected = true
    adopt(base, true)
    state.error = ''
    // A browser driven by automation carries whatever cookie the script planted, so its device copy is never adopted into the account.
    const automated = typeof navigator !== 'undefined' && navigator.webdriver === true
    if (edits.length || (!remote.saved && !automated && !same(base, defaultAppearance()))) await persist()
  }).catch(() => {
    if (!current()) return
    connecting = undefined
    state.error = 'Your account choice could not be loaded. This device keeps its own until it can.'
  })
  connecting = request
  return request
}

function disconnect(): void {
  generation++
  client = undefined
  connecting = undefined
  connected = false
  pending = []
  state.signedIn = false
}

export function useAppearance() {
  start()
  return {
    state: readonly(state),
    appearance: computed(() => state.appearance),
    choice,
    theme,
    appChoice: computed(() => state.app ? state.appearance.apps[state.app] : undefined),
    appDefault,
    appPreset: computed(() => appDefaultTheme(state.app)),
    setApp,
    setPath,
    setTheme,
    clearApp,
    connect,
    disconnect
  }
}

export function resetAppearanceForTests(): void {
  started = false
  generation++
  client = undefined
  connecting = undefined
  channel?.close()
  channel = undefined
  saveQueue = Promise.resolve()
  connected = false
  pending = []
  Object.assign(state, { appearance: defaultAppearance(), app: undefined, path: '', systemDark: false, signedIn: false, saving: false, error: '' })
}
