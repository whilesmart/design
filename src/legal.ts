import { t } from './i18n'

export type LegalPage = 'privacy' | 'terms' | 'cookies'

export const legalLabels: Readonly<Record<LegalPage, string>> = {
  get privacy() { return t('Privacy Statement') },
  get terms() { return t('Terms of Service') },
  get cookies() { return t('Cookie Notice') }
}

export function legalUrl(page: LegalPage): string {
  const base = (import.meta.env.VITE_LEGAL_URL || 'https://legal.whilesmart.com').replace(/\/+$/, '')
  return `${base}/${page}/`
}
