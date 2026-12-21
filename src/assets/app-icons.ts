export const appIcons = {
  accounts: new URL('./app-icons/accounts.svg', import.meta.url).href,
  assistant: new URL('./app-icons/assistant.svg', import.meta.url).href,
  calendar: new URL('./app-icons/calendar.svg', import.meta.url).href,
  chat: new URL('./app-icons/chat.svg', import.meta.url).href,
  console: new URL('./app-icons/console.svg', import.meta.url).href,
  desk: new URL('./app-icons/desk.svg', import.meta.url).href,
  developer: new URL('./app-icons/developer.svg', import.meta.url).href,
  docs: new URL('./app-icons/docs.svg', import.meta.url).href,
  files: new URL('./app-icons/files.svg', import.meta.url).href,
  forms: new URL('./app-icons/forms.svg', import.meta.url).href,
  links: new URL('./app-icons/links.svg', import.meta.url).href,
  mail: new URL('./app-icons/mail.svg', import.meta.url).href,
  meet: new URL('./app-icons/meet.svg', import.meta.url).href,
  mindpad: new URL('./app-icons/mindpad.svg', import.meta.url).href,
  moments: new URL('./app-icons/moments.svg', import.meta.url).href,
  slides: new URL('./app-icons/slides.svg', import.meta.url).href,
  tasks: new URL('./app-icons/tasks.svg', import.meta.url).href,
  whilesmart: new URL('./app-icons/whilesmart.svg', import.meta.url).href,
  workflows: new URL('./app-icons/workflows.svg', import.meta.url).href
}

export function appIconUrl(icon: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(appIcons, icon) ? appIcons[icon as keyof typeof appIcons] : undefined
}
