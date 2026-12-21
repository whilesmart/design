import { computed } from 'vue'
import { appUrl, type WhileSmartApp } from './useAppUrls'
import { appIconUrl } from '../assets/app-icons'

export interface AppDefinition {
  id: string
  name: string
  url: string
  icon: string
  description?: string
  activity?: { types: string[]; inbox?: boolean }
}

export interface AppSwitcherOptions {
  apps?: AppDefinition[]
  additionalApps?: AppDefinition[]
  // Installed apps never replace an app that is already listed, so one cannot take over a bundled app's entry.
  installedApps?: AppDefinition[]
  excludeAppIds?: string[]
  currentAppId?: string
  includeCurrentApp?: boolean
}

interface LauncherApp { id: string; name: string; description: string; host?: WhileSmartApp; path?: string }

const launcherApps: LauncherApp[] = [
  { id: 'meet', name: 'Meet', description: 'Video meetings and shared notes' },
  { id: 'mail', name: 'Mail', description: 'Email management' },
  { id: 'files', name: 'Drive', description: 'File storage and sharing' },
  { id: 'docs', name: 'Docs', description: 'Documents and spreadsheets', host: 'files', path: '/docs' },
  { id: 'slides', name: 'Slides', description: 'Presentations and slide decks', host: 'files', path: '/slides' },
  { id: 'calendar', name: 'Calendar', description: 'Events and scheduling' },
  { id: 'chat', name: 'Chat', description: 'Workplace conversations' },
  { id: 'moments', name: 'Moments', description: 'Capture and share memories' },
  { id: 'accounts', name: 'Account', description: 'Manage your account' },
  { id: 'assistant', name: 'Assistant', description: 'Sessions and scratchpads' },
  { id: 'mindpad', name: 'Mindpad', description: 'Notes and collaborative pads' },
  { id: 'links', name: 'Links', description: 'Short links, bio pages and campaigns' },
  { id: 'forms', name: 'Forms', description: 'Forms, surveys and their responses' },
  { id: 'tasks', name: 'Tasks', description: 'Tasks, projects and drafts from calls' },
  { id: 'console', name: 'Console', description: 'Organization management' },
  { id: 'developer', name: 'Developer', description: 'Apps that sign in with Whilesmart' },
  { id: 'workflows', name: 'Workflows', description: 'Automations across your apps' }
]

function defaultApps(): AppDefinition[] {
  return launcherApps.map(app => ({
    id: app.id,
    name: app.name,
    url: `${appUrl(app.host ?? app.id as WhileSmartApp)}${app.path ?? ''}`,
    icon: appIconUrl(app.id) ?? '',
    description: app.description
  }))
}

const trailingAppIds = ['mindpad', 'console', 'developer']

export function resolveAppSwitcherApps(options: AppSwitcherOptions = {}): AppDefinition[] {
  const merged = [...(options.apps || defaultApps())]
  for (const app of options.additionalApps || []) {
    const existingIndex = merged.findIndex(item => item.id === app.id)
    if (existingIndex >= 0) merged[existingIndex] = app
    else merged.push(app)
  }
  for (const app of options.installedApps || []) {
    if (!merged.some(item => item.id === app.id)) merged.push(app)
  }

  const excluded = new Set(options.excludeAppIds || [])
  if (!options.includeCurrentApp && options.currentAppId) excluded.add(options.currentAppId)
  const rank = (app: AppDefinition) => trailingAppIds.indexOf(app.id)
  return merged
    .filter(app => app.url && !excluded.has(app.id))
    .sort((a, b) => rank(a) - rank(b))
}

export function useAppSwitcher(options: AppDefinition[] | AppSwitcherOptions = {}) {
  const normalizedOptions = Array.isArray(options) ? { apps: options } : options
  const apps = computed(() => resolveAppSwitcherApps(normalizedOptions))

  const getAppUrl = (appId: string): string | undefined => {
    const app = apps.value.find(a => a.id === appId)
    return app?.url
  }

  const navigateToApp = (appId: string, path?: string) => {
    const baseUrl = getAppUrl(appId)
    if (baseUrl) {
      const url = path ? `${baseUrl}${path}` : baseUrl
      window.location.href = url
    }
  }

  const getLoginUrl = (redirectUrl?: string): string => {
    const accountsUrl = getAppUrl('accounts') || appUrl('accounts')
    if (redirectUrl) {
      return `${accountsUrl}/login?redirect=${encodeURIComponent(redirectUrl)}`
    }
    return `${accountsUrl}/login`
  }

  const getCurrentAppId = (): string | undefined => {
    const currentOrigin = window.location.origin
    for (const app of apps.value) {
      try {
        const appOrigin = new URL(app.url).origin
        if (currentOrigin === appOrigin) {
          return app.id
        }
      } catch {
        continue
      }
    }
    return undefined
  }

  return {
    apps,
    getAppUrl,
    navigateToApp,
    getLoginUrl,
    getCurrentAppId
  }
}
