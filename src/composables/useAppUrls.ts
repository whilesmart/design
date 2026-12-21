export type WhileSmartApp =
  | 'accounts'
  | 'assistant'
  | 'calendar'
  | 'chat'
  | 'console'
  | 'desk'
  | 'developer'
  | 'docs'
  | 'files'
  | 'forms'
  | 'links'
  | 'mail'
  | 'mailadmin'
  | 'meet'
  | 'mindpad'
  | 'moments'
  | 'platform'
  | 'slides'
  | 'tasks'
  | 'workflows'

type FilesSite = 'docs' | 'slides'

const productionUrls: Record<Exclude<WhileSmartApp, 'developer'>, string> = {
  accounts: 'https://accounts.whilesmart.com',
  assistant: 'https://assistant.whilesmart.com',
  calendar: 'https://calendar.whilesmart.com',
  chat: 'https://chat.whilesmart.com',
  console: 'https://console.whilesmart.com',
  desk: 'https://workspace.whilesmart.com',
  docs: 'https://docs.whilesmart.com',
  files: 'https://drive.whilesmart.com',
  forms: 'https://forms.whilesmart.com',
  links: 'https://links.whilesmart.com',
  mail: 'https://mail.whilesmart.com',
  mailadmin: 'https://mailadmin.whilesmart.com',
  meet: 'https://meet.whilesmart.com',
  mindpad: 'https://mindpad.whilesmart.com',
  moments: 'https://moments.whilesmart.com',
  platform: 'https://platform.whilesmart.com',
  slides: 'https://slides.whilesmart.com',
  tasks: 'https://tasks.whilesmart.com',
  workflows: 'https://workflows.whilesmart.com'
}

const localUrls: Record<Exclude<WhileSmartApp, FilesSite>, string> = {
  accounts: 'http://localhost:3000',
  assistant: 'http://localhost:3013',
  calendar: 'http://localhost:3005',
  chat: 'http://localhost:3007',
  console: 'http://localhost:3003',
  desk: 'http://localhost:3001',
  developer: 'http://localhost:3016',
  files: 'http://localhost:3004',
  forms: 'http://localhost:3014',
  links: 'http://localhost:3012',
  mail: 'http://localhost:3002',
  mailadmin: 'http://localhost:8088',
  meet: 'http://localhost:3011',
  mindpad: 'http://localhost:3009',
  moments: 'http://localhost:3006',
  platform: 'http://localhost:3008',
  tasks: 'http://localhost:3015',
  workflows: 'http://localhost:3017'
}

const configuredUrls: Partial<Record<WhileSmartApp, string>> = {
  accounts: import.meta.env.VITE_ACCOUNTS_URL,
  assistant: import.meta.env.VITE_ASSISTANT_URL,
  calendar: import.meta.env.VITE_CALENDAR_URL,
  chat: import.meta.env.VITE_CHAT_URL,
  console: import.meta.env.VITE_CONSOLE_URL,
  desk: import.meta.env.VITE_DESK_URL,
  developer: import.meta.env.VITE_DEVELOPER_URL,
  docs: import.meta.env.VITE_DOCS_URL,
  files: import.meta.env.VITE_FILES_URL,
  forms: import.meta.env.VITE_FORMS_URL,
  links: import.meta.env.VITE_LINKS_URL,
  mail: import.meta.env.VITE_MAIL_URL,
  mailadmin: import.meta.env.VITE_MAILADMIN_URL,
  meet: import.meta.env.VITE_MEET_URL,
  mindpad: import.meta.env.VITE_MINDPAD_URL,
  moments: import.meta.env.VITE_MOMENTS_URL,
  platform: import.meta.env.VITE_PLATFORM_URL,
  slides: import.meta.env.VITE_SLIDES_URL,
  tasks: import.meta.env.VITE_TASKS_URL,
  workflows: import.meta.env.VITE_WORKFLOWS_URL
}

export function isLocalHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1'
}

// Where this is running, asked rather than assumed. A server has no window,
// and this is read while the module loads, so assuming one means the library
// cannot be imported anywhere but a browser.
export function currentHostname(): string {
  return typeof window === 'undefined' ? '' : window.location.hostname
}

export function appUrl(app: WhileSmartApp, hostname = currentHostname()): string {
  const configuredUrl = configuredUrls[app]
  if (configuredUrl) return configuredUrl.replace(/\/$/, '')
  if (app === 'docs' || app === 'slides') {
    if (configuredUrls.files || isLocalHostname(hostname)) return `${appUrl('files', hostname)}/${app}`
    return productionUrls[app]
  }
  if (isLocalHostname(hostname)) return localUrls[app]
  return app === 'developer' ? '' : productionUrls[app]
}

export type WorkspaceApi = 'accounts' | 'console' | 'files'

const productionApi = 'https://deskapi.whilesmart.com'
const apiPaths: Record<WorkspaceApi, string> = { accounts: '', console: '/api/console', files: '/api/files' }
const configuredApis: Partial<Record<WorkspaceApi, string>> = {
  accounts: import.meta.env.VITE_CAS_API_URL,
  console: import.meta.env.VITE_CONSOLE_API_URL,
  files: import.meta.env.VITE_FILES_API_URL
}

// A local app proxies the Workspace API on its own origin, so the local answer is a path.
export function apiUrl(api: WorkspaceApi, hostname = currentHostname()): string {
  const configured = configuredApis[api]
  if (configured) return configured.replace(/\/$/, '')
  return (isLocalHostname(hostname) ? '' : productionApi) + apiPaths[api]
}

export interface ConversationLaunchOptions {
  ownerType: string
  ownerId: string
  ownerName: string
  ownerHref?: string
  participants?: string[]
  messages?: string[]
}

export function conversationUrl(options: ConversationLaunchOptions, hostname = currentHostname()): string {
  const url = new URL('/chat', appUrl('chat', hostname))
  url.searchParams.set('owner_type', options.ownerType)
  url.searchParams.set('owner_id', options.ownerId)
  url.searchParams.set('owner_name', options.ownerName)
  if (options.ownerHref) url.searchParams.set('owner_href', options.ownerHref)
  for (const participant of options.participants || []) url.searchParams.append('participant', participant)
  for (const message of options.messages || []) {
    if (message.trim()) url.searchParams.append('message', message.trim())
  }
  return url.toString()
}

/* Store listings for the Desk mobile app. While a key is empty the landing
   pages render a plain availability line in place of that store's button. */
export const mobileAppUrls: { ios?: string; android?: string } = {}
