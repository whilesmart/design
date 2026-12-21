import { ref, shallowRef, watch } from 'vue'
import { consoleBaseUrl, type WorkspaceRef } from './useInstalledApps'
import type { AppDefinition } from './useAppSwitcher'

export interface ActivitySource { app: string; type: string; id: string }
interface Entry { id: string; source: ActivitySource; summary: string }
interface ActivityEntry extends Entry { occurred_at: string }
interface InboxEntry extends Entry { created_at: string; read_at: string | null; excerpt: string }
interface Page<T> { items: T[]; next_cursor?: string }
type Filter = 'unread' | 'all'
type Mark = { read?: boolean; done?: boolean; snooze_until?: string }

export interface ActivityClient {
  records?: {
    label: string
    list(cursor?: string): Promise<Page<{ resource: ActivitySource; title: string }>>
  }[]
  activity: {
    list(source: ActivitySource, options: { cursor?: string }): Promise<Page<ActivityEntry>>
  }
  inbox: {
    list(options: { filter: Filter; cursor?: string }): Promise<Page<InboxEntry>>
    mark(id: string, change: Mark): Promise<unknown>
    readAll(): Promise<unknown>
  }
}

export function sessionActivity(owner: WorkspaceRef, apps: AppDefinition[] = []): ActivityClient {
  async function request<T>(path: string, params: Record<string, string>, body?: Mark): Promise<T> {
    const result = await fetch(consoleBaseUrl() + path + (Object.keys(params).length ? '?' + new URLSearchParams(params) : ''), {
      method: body ? 'POST' : 'GET', credentials: 'include', redirect: 'error', cache: 'no-store',
      headers: { 'X-Owner-Type': owner.owner_type, 'X-Owner-ID': owner.owner_id, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: JSON.stringify(body)
    })
    if (!result.ok) throw Object.assign(new Error(), { status: result.status })
    return result.json()
  }

  return {
    records: apps.flatMap(app => (app.activity?.types ?? []).map(type => ({
      label: app.name + ' · ' + type,
      list: (cursor?: string) => request<Page<{ resource: ActivitySource; title: string }>>(
        '/resources/' + encodeURIComponent(app.id), { type, ...(cursor && { cursor }) }
      )
    }))),
    activity: {
      list: ({ app, type, id }, { cursor }) => request('/activity', { app, type, id, ...(cursor && { cursor }) })
    },
    inbox: {
      list: ({ filter, cursor }) => request('/inbox', { filter, ...(cursor && { cursor }) }),
      mark: (id, change) => request('/inbox/' + encodeURIComponent(id), {}, change),
      readAll: () => request('/inbox/read-all', {}, {})
    }
  }
}

export function useRecordFeed<T>(key: () => unknown, list: (cursor?: string) => Promise<Page<T>>) {
  const rows = shallowRef<T[]>([])
  const next = ref<string>()
  const busy = ref(false)
  const error = ref<'denied' | 'unavailable'>()
  let latest = 0

  async function load(cursor?: string, change?: () => Promise<unknown>) {
    const version = ++latest
    busy.value = true
    error.value = undefined
    if (!cursor) {
      rows.value = []
      next.value = undefined
    }
    try {
      if (change) await change()
      if (version !== latest) return
      const page = await list(cursor)
      if (version !== latest) return
      rows.value = [...rows.value, ...page.items]
      next.value = page.next_cursor
    } catch (cause) {
      if (version !== latest) return
      rows.value = []
      next.value = undefined
      error.value = [401, 403, 404].includes((cause as { status?: number })?.status ?? 0) ? 'denied' : 'unavailable'
    } finally {
      if (version === latest) busy.value = false
    }
  }

  watch(key, () => load(), { immediate: true })
  return { rows, next, busy, error, load }
}
