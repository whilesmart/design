import { createApp, h } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import DsInbox from './DsInbox.vue'
import { sessionActivity } from '../composables/recordActivity'
import { installedAppDefinition } from '../composables/useInstalledApps'
import launcher from '../__fixtures__/workspace/installed-launcher.json'
import records from '../__fixtures__/workspace/resource-records.json'
import captured from '../__fixtures__/workspace/activity-inbox.json'

const mounted: Array<() => void> = []

afterEach(() => {
  while (mounted.length) mounted.pop()!()
  vi.unstubAllGlobals()
})

function mount(client: ReturnType<typeof sessionActivity>) {
  const root = document.createElement('div')
  document.body.append(root)
  const app = createApp({ render: () => h(DsInbox, { client }) })
  app.mount(root)
  mounted.push(() => { app.unmount(); root.remove() })
  const click = async (label: string) => {
    const button = await vi.waitFor(() => {
      const match = [...root.querySelectorAll('button')].find(el => el.textContent?.trim() === label)
      expect(match).toBeTruthy()
      return match!
    })
    button.click()
  }
  return { root, click }
}

it('opens record history and marks the current recipient’s item read', async () => {
  const item = captured.inbox.items[0]!
  const owner = item.source.owner
  const responses = [captured.inbox, captured.activity, captured.inbox, captured.mark, captured.inbox]
  const request = vi.fn(async () => Response.json(responses.shift()))
  vi.stubGlobal('fetch', request)
  const { root, click } = mount(sessionActivity({ owner_type: owner.type, owner_id: owner.id }))
  await click('View activity')
  await vi.waitFor(() => expect(root.querySelector('time')?.dateTime).toBe(captured.activity.items[0]!.occurred_at))
  expect(request).toHaveBeenCalledWith(expect.stringContaining('/activity?app=sites&type=page&id=' + item.source.id), expect.objectContaining({
    headers: expect.objectContaining({ 'X-Owner-ID': owner.id })
  }))
  await click('Back to inbox')
  await click('Mark read')
  await vi.waitFor(() => expect(request).toHaveBeenCalledWith(expect.stringContaining('/inbox/' + item.id),
    expect.objectContaining({ method: 'POST', body: JSON.stringify({ read: true }) })))
})

it('opens a record of an installed app without an inbox item', async () => {
  const owner = captured.inbox.items[0]!.source.owner
  const workspace = { owner_type: owner.type, owner_id: owner.id }
  const app = installedAppDefinition(launcher.apps[0] as never, workspace)!
  const responses = [captured.authorInbox, records, captured.authorActivity]
  const request = vi.fn(async () => Response.json(responses.shift()))
  vi.stubGlobal('fetch', request)
  const { root, click } = mount(sessionActivity(workspace, [app]))
  await click('Sites · page')
  await click(records.items[0]!.title)
  await vi.waitFor(() => expect(root.querySelector('time')?.dateTime).toBe(captured.activity.items[0]!.occurred_at))
  expect(request).toHaveBeenCalledWith(expect.stringContaining('/resources/sites?type=page'), expect.anything())
})

it('says the inbox could not load when Workspace does not answer', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
  const { root } = mount(sessionActivity({ owner_type: 'user', owner_id: '94e5dc09-c122-4ca4-bb7e-5733a077d6ee' }))
  await vi.waitFor(() => expect(root.textContent).toContain('Could not load your inbox'))
})
