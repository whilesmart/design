<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ThemeChoice } from '../composables/workspaceAccount'
import DsSegmented, { type Segment } from './DsSegmented.vue'
import { useAppearance, type AppearanceScope } from '../composables/useAppearance'

const props = withDefaults(defineProps<{ appName?: string; appOnly?: boolean }>(), { appName: undefined, appOnly: false })

const appearance = useAppearance()
const themes: Segment[] = [{ key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }, { key: 'system', label: 'System' }]
const scopes = computed<Segment[]>(() => [{ key: 'all', label: 'Use for all apps' }, { key: 'app', label: props.appName ? `Only ${props.appName}` : 'Only this app' }])
const hasApp = computed(() => Boolean(appearance.state.app))
const scope = ref<AppearanceScope>(appearance.appChoice.value ? 'app' : 'all')
watch(() => appearance.appChoice.value, value => { scope.value = value ? 'app' : 'all' })
const preset = computed(() => appearance.appPreset.value)
const capital = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
const appThemes = computed<Segment[]>(() => [{ key: 'default', label: preset.value ? `${capital(preset.value.theme)} (${props.appName ?? 'app'} default)` : 'Same as all apps' }, ...themes])
const appDefaultNote = computed(() => {
  const theme = appearance.appDefault.value
  if (!theme || props.appOnly) return ''
  const name = props.appName ?? 'This app'
  return `${name} ${theme.label} stay ${theme.theme} until you choose a theme for Only ${props.appName ?? 'this app'}.`
})

function pick(value: string) {
  void appearance.setTheme(value as ThemeChoice, hasApp.value ? scope.value : 'all')
}

function pickForApp(value: string) {
  const app = appearance.state.app
  if (!app) return
  if (value === 'default') void appearance.clearApp(app)
  else void appearance.setTheme(value as ThemeChoice, 'app', app)
}

function changeScope(value: string) {
  scope.value = value as AppearanceScope
  void appearance.setTheme(appearance.choice.value, scope.value)
}
</script>

<template>
  <div class="ds-appearance-switch" role="group" aria-label="Appearance">
    <span class="ds-appearance-switch__label">Appearance</span>
    <template v-if="appOnly && hasApp">
      <DsSegmented :model-value="appearance.appChoice.value ?? 'default'" :options="appThemes" :label="`Theme for ${appName ?? 'this app'}`" size="sm" wrap @update:model-value="pickForApp" />
      <p class="ds-appearance-switch__note">{{ preset ? `${capital(preset.theme)} (${appName ?? 'app'} default) keeps ${preset.label} ${preset.theme} whatever your theme for all apps is. Light, Dark and System apply to ${appName ?? 'this app'} only.` : `Applies to ${appName ?? 'this app'} only.` }} Saved to your account when you are signed in.</p>
    </template>
    <template v-else>
      <DsSegmented :model-value="appearance.choice.value" :options="themes" label="Theme" size="sm" wrap @update:model-value="pick" />
      <DsSegmented v-if="hasApp" :model-value="scope" :options="scopes" label="Apply the theme to" size="sm" wrap @update:model-value="changeScope" />
      <p v-if="appDefaultNote" class="ds-appearance-switch__note">{{ appDefaultNote }}</p>
    </template>
    <p v-if="appearance.state.error" class="ds-appearance-switch__note" role="status">{{ appearance.state.error }}</p>
  </div>
</template>

<style scoped>
.ds-appearance-switch { display: grid; gap: var(--ds-space-2); }
.ds-appearance-switch__label { color: var(--ds-text-secondary); font-size: var(--ds-text-xs); font-weight: var(--ds-font-semibold); }
.ds-appearance-switch__note { margin: 0; color: var(--ds-text-secondary); font-size: var(--ds-text-xs); }
</style>
