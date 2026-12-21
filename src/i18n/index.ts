import { computed, ref, shallowReactive } from 'vue'
import { sharedCookieDomain } from '../composables/workspaceAccount'

export type Catalog = Record<string, string | Record<string, string>>
export type TranslateParams = Record<string, string | number | null | undefined>

export const SOURCE_LANGUAGE = 'en'

export const LANGUAGES = [
  { code: 'en', name: 'English', englishName: 'English' },
  { code: 'de', name: 'Deutsch', englishName: 'German' },
  { code: 'es', name: 'Español', englishName: 'Spanish' },
  { code: 'fr', name: 'Français', englishName: 'French' },
  { code: 'it', name: 'Italiano', englishName: 'Italian' },
  { code: 'ru', name: 'Русский', englishName: 'Russian' },
  { code: 'ar', name: 'العربية', englishName: 'Arabic' },
  { code: 'zh', name: '中文 (简体)', englishName: 'Simplified Chinese' }
] as const

export type LanguageCode = typeof LANGUAGES[number]['code']

export const LANGUAGE_COOKIE = 'desk_language'
const LANGUAGE_STORAGE_KEY = 'desk-language'

const catalogLoaders: Record<string, () => Promise<Catalog>> = Object.fromEntries(
  Object.entries(import.meta.glob<Catalog>('./locales/*.json', { import: 'default' }))
    .map(([path, load]) => [path.replace(/^.*\/(\w+)\.json$/, '$1'), load])
)

export function isLanguage(code: unknown): code is LanguageCode {
  return typeof code === 'string' && LANGUAGES.some(language => language.code === code)
}

export function matchLanguage(tags: readonly string[]): LanguageCode {
  for (const tag of tags) {
    const base = String(tag || '').trim().toLowerCase().split(/[-_]/)[0]
    if (base === 'zh') {
      try {
        if (new Intl.Locale(tag.trim().replaceAll('_', '-')).maximize().script !== 'Hans') continue
      } catch { continue }
    }
    if (isLanguage(base)) return base
  }
  return SOURCE_LANGUAGE
}

function interpolate(text: string, params?: TranslateParams): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined || value === null ? match : String(value)
  })
}

const language = ref<LanguageCode>(SOURCE_LANGUAGE)
const catalogs = shallowReactive<Partial<Record<LanguageCode, Catalog>>>({})
let started: Promise<LanguageCode> | undefined

function storage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}

export function readStoredLanguage(cookie = typeof document === 'undefined' ? '' : document.cookie): LanguageCode | undefined {
  const entry = cookie.split(/;\s*/).find(part => part.startsWith(`${LANGUAGE_COOKIE}=`))
  const fromCookie = entry ? decodeURIComponent(entry.slice(LANGUAGE_COOKIE.length + 1)) : undefined
  if (isLanguage(fromCookie)) return fromCookie
  let stored: string | null = null
  try { stored = storage()?.getItem(LANGUAGE_STORAGE_KEY) ?? null } catch { stored = null }
  return isLanguage(stored) ? stored : undefined
}

function storeLanguage(code: LanguageCode): void {
  try { storage()?.setItem(LANGUAGE_STORAGE_KEY, code) } catch { /* private mode keeps the cookie only */ }
  if (typeof document === 'undefined') return
  const domain = typeof location === 'undefined' ? undefined : sharedCookieDomain(location.hostname)
  document.cookie = `${LANGUAGE_COOKIE}=${encodeURIComponent(code)}; path=/; max-age=31536000; SameSite=Lax${domain ? `; domain=${domain}` : ''}`
}

async function activate(code: LanguageCode): Promise<LanguageCode> {
  try {
    if (code !== SOURCE_LANGUAGE && !catalogs[code] && catalogLoaders[code]) catalogs[code] = await catalogLoaders[code]()
  } catch { code = SOURCE_LANGUAGE }
  language.value = code
  return code
}

// Starts the shell in the language this browser chose in any Workspace app, else the browser's own.
// It only translates the shell; the host app's own text is the host's to translate.
export function startI18n(): Promise<LanguageCode> {
  if (started) return started
  const browser = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language].filter(Boolean)
  started = activate(readStoredLanguage() ?? matchLanguage(browser))
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const follow = () => {
      if (document.visibilityState === 'hidden') return
      const stored = readStoredLanguage()
      if (stored && stored !== language.value) void activate(stored)
    }
    window.addEventListener('focus', follow)
    document.addEventListener('visibilitychange', follow)
  }
  return started
}

export interface LanguageSync {
  load?: () => Promise<string | null | undefined>
  save?: (language: LanguageCode) => Promise<void>
}

let sync: LanguageSync | undefined
let connected = false
let connecting: Promise<void> | undefined
let pendingChoice: LanguageCode | undefined
let generation = 0

async function saveToAccount(code: LanguageCode): Promise<void> {
  try { await sync?.save?.(code) } catch { /* the choice stays on this device */ }
}

export async function setLanguage(code: string): Promise<LanguageCode> {
  const next = isLanguage(code) ? code : SOURCE_LANGUAGE
  const active = await activate(next)
  storeLanguage(next)
  if (sync && connected) await saveToAccount(next)
  else {
    pendingChoice = next
    if (sync && !connecting) await connectLanguageSync(sync)
  }
  return active
}

export function connectLanguageSync(next: LanguageSync | undefined): Promise<void> {
  if (!next) {
    generation++
    sync = undefined
    connected = false
    connecting = undefined
    pendingChoice = undefined
    return Promise.resolve()
  }
  if (connecting && sync === next) return connecting
  const ticket = ++generation
  sync = next
  connected = false
  const request = (async () => {
    let saved: string | null | undefined
    try { saved = next.load ? await next.load() : undefined }
    catch {
      if (ticket === generation) connecting = undefined
      return
    }
    if (ticket !== generation) return
    connected = true
    connecting = undefined
    const choice = pendingChoice
    pendingChoice = undefined
    if (choice) { await saveToAccount(choice); return }
    if (isLanguage(saved)) {
      if (saved !== language.value) {
        storeLanguage(saved)
        await activate(saved)
      }
      return
    }
    const device = readStoredLanguage()
    const automated = typeof navigator !== 'undefined' && navigator.webdriver === true
    if (device && !automated) await saveToAccount(device)
  })()
  connecting = request
  return request
}

export const currentLanguage = computed(() => language.value)

export function t(text: string, params?: TranslateParams): string {
  const entry = catalogs[language.value]?.[text]
  return interpolate(typeof entry === 'string' && entry ? entry : text, params)
}
