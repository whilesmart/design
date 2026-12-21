import { computed, reactive } from 'vue'
import { WORKSPACE_COOKIE, ownerKey, parseOwnerKey, readWorkspaceHint, resolveCurrentOwner, sharedCookieDomain, type OwnerRef, type WorkspaceOwner } from './workspaceAccount'

interface WorkspaceClient { selectWorkspace: (owner: OwnerRef) => Promise<unknown> }
interface Session { user: { id: string }; owners?: WorkspaceOwner[]; current_owner?: OwnerRef }

const state = reactive({ owners: [] as WorkspaceOwner[], key: '', userId: '', ready: false, error: '' })
const listeners = new Set<(owner: WorkspaceOwner) => void>()
let client: WorkspaceClient | undefined
let channel: BroadcastChannel | undefined

function writeHint(key: string): void {
  if (typeof document === 'undefined') return
  const domain = sharedCookieDomain(location.hostname)
  document.cookie = `${WORKSPACE_COOKIE}=${encodeURIComponent(key)}; path=/; max-age=31536000; SameSite=Lax${domain ? `; domain=${domain}` : ''}`
}

function apply(key: string, announce: boolean): void {
  if (key === state.key) return
  const owner = state.owners.find(entry => ownerKey(entry) === key)
  if (!owner) return
  state.key = key
  writeHint(key)
  if (announce) channel?.postMessage({ key })
  for (const listener of listeners) listener(owner)
}

function listen(): void {
  if (channel || typeof BroadcastChannel === 'undefined') return
  channel = new BroadcastChannel('desk-workspace')
  channel.onmessage = event => { if (typeof event.data?.key === 'string') apply(event.data.key, false) }
}

// The workspace the person is working in, shared with every Workspace app open in this browser.
export function useCurrentWorkspace() {
  const current = computed(() => state.owners.find(owner => ownerKey(owner) === state.key))

  function initialize(session: Session, workspaceClient: WorkspaceClient, options: { requested?: string | OwnerRef } = {}): WorkspaceOwner | undefined {
    client = workspaceClient
    state.userId = session.user.id
    state.owners = session.owners?.length ? session.owners : [{ owner_type: 'user', owner_id: session.user.id, name: 'Personal' }]
    const requested = typeof options.requested === 'string' ? parseOwnerKey(options.requested) : options.requested
    const owner = resolveCurrentOwner(state.owners, { requested, current: session.current_owner, hint: readWorkspaceHint(), userId: session.user.id })
    state.key = owner ? ownerKey(owner) : ''
    if (owner) writeHint(state.key)
    state.ready = true
    listen()
    return owner
  }

  async function select(key: string): Promise<void> {
    const previous = state.key
    const owner = state.owners.find(entry => ownerKey(entry) === key)
    if (!owner || key === previous) return
    state.error = ''
    apply(key, true)
    try { await client?.selectWorkspace(owner) }
    catch (failure) {
      const status = (failure as { status?: number })?.status
      if (status === 404) return
      state.error = status === 422 ? 'You are no longer a member of that workspace.' : 'Your workspace choice could not be saved. It applies on this device until you switch again.'
      if (status === 422) apply(previous, true)
    }
  }

  function headers(): Record<string, string> {
    const owner = current.value
    return owner && owner.owner_type !== 'user' ? { 'X-Owner-Type': owner.owner_type, 'X-Owner-ID': owner.owner_id } : {}
  }

  function onChange(listener: (owner: WorkspaceOwner) => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return {
    owners: computed(() => state.owners),
    key: computed(() => state.key),
    ready: computed(() => state.ready),
    error: computed(() => state.error),
    current,
    initialize,
    select,
    headers,
    onChange
  }
}
