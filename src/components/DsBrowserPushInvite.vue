<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '../i18n'
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'
import { sharedCookieDomain } from '../composables/workspaceAccount'
import { INVITE_COOKIE, INVITE_PAUSE, type BrowserPushState } from '../composables/useBrowserPush'

// The shell's invitation to turn on browser notifications. It is an in-page card: the browser's own permission
// request only follows a click on Turn on.
// aboveHelper lifts the card over the floating helper button in the same corner, so neither covers the other.
const props = defineProps<{ status: BrowserPushState; busy: boolean; error: string; aboveHelper?: boolean }>()
const emit = defineEmits<{ enable: [] }>()

function readDismissals(): { count: number; until: number } {
  const entry = typeof document === 'undefined' ? '' : document.cookie.split('; ').find(part => part.startsWith(`${INVITE_COOKIE}=`)) ?? ''
  const [count = 0, until = 0] = decodeURIComponent(entry.slice(INVITE_COOKIE.length + 1)).split(':').map(Number)
  return { count: Number.isFinite(count) ? count : 0, until: Number.isFinite(until) ? until : 0 }
}

const dismissals = ref(readDismissals())
const embedded = typeof window !== 'undefined' && window.self !== window.top
// Phones and tablets are touch first; a computer has a precise pointer, even with a touch screen.
const touchDevice = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
const visible = computed(() => !embedded && (props.status === 'off' || props.busy)
  && dismissals.value.count < 2 && Date.now() >= dismissals.value.until)

function notNow() {
  const count = dismissals.value.count + 1
  const until = Date.now() + INVITE_PAUSE
  const shared = sharedCookieDomain(location.hostname)
  const domain = shared ? `; domain=${shared}` : ''
  document.cookie = `${INVITE_COOKIE}=${encodeURIComponent(`${count}:${until}`)}; path=/; max-age=${60 * 60 * 24 * 400}; SameSite=Lax${domain}`
  dismissals.value = { count, until }
}
</script>

<template>
  <aside v-if="visible" :class="['ds-push-invite', { 'ds-push-invite--above-helper': aboveHelper }]" role="dialog" aria-modal="false" :aria-label="t('Browser notifications')">
    <DsIcon name="solar:bell-linear" class="ds-push-invite__icon" />
    <p class="ds-push-invite__text">{{ touchDevice ? t('Get notified about reminders, mentions and approvals on this device') : t('Get notified about reminders, mentions and approvals on this computer') }}</p>
    <div class="ds-push-invite__actions">
      <DsButton size="sm" :loading="busy" @click="emit('enable')">{{ t('Turn on') }}</DsButton>
      <DsButton size="sm" variant="ghost" :disabled="busy" @click="notNow">{{ t('Not now') }}</DsButton>
    </div>
    <p v-if="error" class="ds-push-invite__error" role="alert">{{ t('Browser notifications could not be turned on. Try again.') }}</p>
  </aside>
</template>

<style scoped>
.ds-push-invite { position: fixed; inset-block-end: calc(var(--ds-space-4) + env(safe-area-inset-bottom, 0px)); inset-inline-end: var(--ds-space-4); z-index: 60; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--ds-space-2) var(--ds-space-3); align-items: start; max-inline-size: 22rem; padding: var(--ds-space-3) var(--ds-space-4); border: 1px solid var(--ds-border-base); border-radius: var(--ds-radius-card); background: var(--ds-bg-elevated); box-shadow: var(--ds-shadow-lg); font-size: var(--ds-text-sm); }
.ds-push-invite--above-helper { inset-block-end: calc(var(--ds-space-4) + var(--ds-assistant-clearance) + env(safe-area-inset-bottom, 0px)); }
@media (max-width: 600px) { .ds-push-invite { inset-inline-start: var(--ds-space-4); max-inline-size: none; } }
.ds-push-invite__icon { color: var(--ds-interactive-primary); font-size: 1.25rem; }
.ds-push-invite__text { margin: 0; color: var(--ds-text-primary); }
.ds-push-invite__actions { display: flex; grid-column: 2; gap: var(--ds-space-1); }
.ds-push-invite__error { grid-column: 2; margin: 0; color: var(--ds-status-error-text); }
</style>
