import { ref } from 'vue'
import type { AppDefinition } from './useAppSwitcher'
import { apiUrl } from './useAppUrls'

export interface InstalledLauncherEntry {
  id: string
  name: string
  description: string
  publisher: string
  icon_digest: string
  access: 'view' | 'edit'
  activity?: AppDefinition['activity']
}

export interface WorkspaceRef { owner_type: string; owner_id: string }

export const consoleBaseUrl = () => apiUrl('console')

const digestPattern = /^[a-f0-9]{64}$/
const idPattern = /^[a-z][a-z0-9_]{0,31}$/

export function installedAppDefinition(entry: InstalledLauncherEntry, workspace: WorkspaceRef, base = consoleBaseUrl()): AppDefinition | undefined {
  if (!idPattern.test(entry.id) || !digestPattern.test(entry.icon_digest)) return undefined
  const query = new URLSearchParams({ owner_type: workspace.owner_type, owner_id: workspace.owner_id })
  return {
    id: entry.id,
    name: entry.name,
    url: `${base}/installations/${entry.id}/launch?${query}`,
    icon: `${base}/app-icons/${entry.icon_digest}.png`,
    description: entry.description,
    activity: entry.activity
  }
}

const apps = ref<AppDefinition[]>([])
let requested = ''

// useInstalledApps holds the apps the operator installed that the person can open in the current
// workspace. Any failure leaves the list empty: bundled apps never depend on it.
export function useInstalledApps() {
  async function load(workspace: WorkspaceRef | undefined, fetcher: typeof fetch = fetch): Promise<void> {
    if (!workspace) { apps.value = []; requested = ''; return }
    const key = `${workspace.owner_type}:${workspace.owner_id}`
    requested = key
    try {
      const query = new URLSearchParams({ owner_type: workspace.owner_type, owner_id: workspace.owner_id })
      const response = await fetcher(`${consoleBaseUrl()}/launcher?${query}`, { credentials: 'include', cache: 'no-store' })
      if (!response.ok) throw new Error('Launcher unavailable')
      const body = await response.json() as { apps?: InstalledLauncherEntry[] }
      if (requested !== key) return
      apps.value = (body.apps || []).map(entry => installedAppDefinition(entry, workspace)).filter((app): app is AppDefinition => Boolean(app))
    } catch {
      if (requested === key) apps.value = []
    }
  }

  function clear(): void { apps.value = []; requested = '' }

  return { apps, load, clear }
}
