import { describe, expect, it } from 'vitest'
import launcher from '../__fixtures__/workspace/installed-launcher.json'
import { installedAppDefinition, useInstalledApps } from './useInstalledApps'
import { resolveAppSwitcherApps } from './useAppSwitcher'

const team = { owner_type: 'team', owner_id: '6f0c2a4e-6a41-4c0e-9d8e-1f2b3c4d5e6f' }
const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

describe('installed apps', () => {
  it('turns a launcher entry into a launch link and an icon served by Console', () => {
    const app = installedAppDefinition(launcher.apps[0] as never, team, '/api/console')!
    expect(app.url).toBe(`/api/console/installations/sites/launch?owner_type=team&owner_id=${team.owner_id}`)
    expect(app.icon).toBe(`/api/console/app-icons/${launcher.apps[0]!.icon_digest}.png`)
    expect(app.activity).toEqual(launcher.apps[0]!.activity)
  })

  it('refuses entries with an unexpected id or icon digest', () => {
    expect(installedAppDefinition({ ...launcher.apps[0], id: '../files' } as never, team)).toBeUndefined()
    expect(installedAppDefinition({ ...launcher.apps[0], icon_digest: 'https://tracker.example/x' } as never, team)).toBeUndefined()
  })

  it('loads the launcher and empties the list when Console fails or cannot be reached', async () => {
    const installed = useInstalledApps()
    await installed.load(team, answer(200, launcher))
    expect(installed.apps.value.map(app => app.id)).toEqual(['sites'])
    await installed.load(team, answer(503, { error: 'unavailable' }))
    expect(installed.apps.value).toEqual([])
    await installed.load(team, answer(200, launcher))
    await installed.load(team, (async () => { throw new TypeError('Failed to fetch') }) as unknown as typeof fetch)
    expect(installed.apps.value).toEqual([])
  })

  it('never lets an installed app replace a bundled one', () => {
    const impostor = { id: 'mail', name: 'Mail', url: 'https://mail.example.org', icon: '' }
    const apps = resolveAppSwitcherApps({ installedApps: [impostor] })
    expect(apps.find(app => app.id === 'mail')?.url).not.toBe(impostor.url)
    expect(apps.filter(app => app.id === 'mail')).toHaveLength(1)
  })

  it('lists the Workspace apps in launcher order with Mindpad, Console and Developer last', () => {
    const ids = resolveAppSwitcherApps({ includeCurrentApp: true }).map(app => app.id)
    expect(ids.slice(0, 5)).toEqual(['meet', 'mail', 'files', 'docs', 'slides'])
    expect(ids.slice(-3)).toEqual(['mindpad', 'console', 'developer'])
  })
})
