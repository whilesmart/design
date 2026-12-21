import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import DashboardLayout from './DashboardLayout.vue'
import { useCurrentWorkspace } from '../composables/useCurrentWorkspace'
import { appUrl } from '../composables/useAppUrls'
import me from '../__fixtures__/workspace/cas-me-member.json'
import launcher from '../__fixtures__/workspace/installed-launcher.json'
import appearance from '../__fixtures__/workspace/appearance.json'
import language from '../__fixtures__/workspace/language.json'
import push from '../__fixtures__/workspace/push.json'

const user = { first_name: me.user.first_name, last_name: me.user.last_name, email: me.user.email }
const unmount: Array<() => void> = []

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) })
})

afterEach(() => {
  while (unmount.length) unmount.pop()!()
  vi.unstubAllGlobals()
})

const routes: Record<string, unknown> = {
  '/auth/me': me,
  '/launcher': launcher,
  '/auth/appearance': appearance.unsaved,
  '/auth/language': language.unsaved,
  '/auth/push-config': push.config_off
}

function workspaceAnswers() {
  return vi.fn(async (input: string) => {
    const path = new URL(input, 'http://localhost').pathname.replace(/^\/api\/console/, '')
    return path in routes ? Response.json(routes[path]) : Response.json({ error: 'not found' }, { status: 404 })
  })
}

async function mount(props: Record<string, unknown> = {}) {
  const root = document.createElement('div')
  document.body.append(root)
  const app = createApp({ render: () => h(DashboardLayout, { user, currentAppId: 'pages', ...props }) })
  app.mount(root)
  unmount.push(() => { app.unmount(); root.remove() })
  await nextTick()
  return root
}

async function open(root: HTMLElement, selector: string) {
  root.querySelector<HTMLButtonElement>(selector)!.click()
  await nextTick()
}

describe('outside Workspace', () => {
  it('keeps the shell working when no Workspace API answers', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    const root = await mount()
    await new Promise(resolve => setTimeout(resolve, 0))
    await open(root, '.apps-btn')
    const names = [...root.querySelectorAll('.app-label')].map(el => el.textContent)
    expect(names).toContain('Mail')
    expect(names).toContain('Drive')
    await open(root, '.user-btn')
    expect(root.querySelector('.user-workspaces')).toBeNull()
    expect(root.querySelector('.ds-appearance-switch [role="status"]')).toBeNull()
    expect(root.querySelector('.assistant-corner')).toBeNull()
    expect(root.querySelector('[data-testid="account-billing-link"]')?.getAttribute('href')).toBe(`${appUrl('console')}/billing`)
  })
})

describe('signed in to Workspace', () => {
  it('lists the apps installed in the workspace beside the bundled ones', async () => {
    const fetch = workspaceAnswers()
    vi.stubGlobal('fetch', fetch)
    const root = await mount()
    await vi.waitFor(() => expect(useCurrentWorkspace().ready.value).toBe(true))
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith(expect.stringContaining(`/launcher?owner_type=user&owner_id=${me.user.id}`), expect.objectContaining({ credentials: 'include' })))
    await open(root, '.apps-btn')
    await vi.waitFor(() => expect([...root.querySelectorAll('.app-label')].map(el => el.textContent)).toContain(launcher.apps[0]!.name))
    expect(root.querySelector('.assistant-corner')).not.toBeNull()
  })

  it('opens the billing of the workspace the person is in', async () => {
    vi.stubGlobal('fetch', workspaceAnswers())
    const team = { owner_type: 'team', owner_id: '6b1d2c84-3f0e-4a57-9c21-7e5d8a40b913', name: 'Okafor Studio' }
    const personal = me.owners[0]!
    useCurrentWorkspace().initialize({ user: me.user, owners: [personal, team], current_owner: team }, { selectWorkspace: async () => ({}) }, { requested: team })
    const root = await mount()
    await open(root, '.user-btn')
    expect(root.querySelector('[data-testid="account-billing-link"]')?.getAttribute('href')).toBe(`${appUrl('console')}/org/${team.owner_id}/billing`)
    expect(root.querySelector('[data-testid="notification-settings-link"]')?.getAttribute('href')).toBe(`${appUrl('accounts')}/settings/notifications`)
    expect([...root.querySelectorAll('.user-workspaces__item')].map(el => el.textContent?.trim())).toEqual(['Personal', team.name])
  })

  it('lets a view use the whole top bar between the sidebar and the account controls', async () => {
    vi.stubGlobal('fetch', workspaceAnswers())
    const search = await mount()
    expect(search.querySelector('.navbar')?.classList.contains('navbar--full')).toBe(false)
    const full = await mount({ centerWidth: 'full' })
    expect(full.querySelector('.navbar')?.classList.contains('navbar--full')).toBe(true)
  })

  it('takes its brand icon from the current app unless one is given', async () => {
    vi.stubGlobal('fetch', workspaceAnswers())
    const mark = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E'
    const listed = await mount({ additionalApps: [{ id: 'pages', name: 'Pages', url: 'https://pages.example.test/', icon: mark }] })
    expect(listed.querySelector('.brand-icon')?.getAttribute('src')).toBe(mark)
  })
})
