<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { legalLabels, legalUrl } from '../legal'
import { useLayoutConfig } from '../composables/useLayoutConfig'
import { resolveAppSwitcherApps, type AppDefinition } from '../composables/useAppSwitcher'
import { setAssistantIdentity, useOrganizationBrand, type AssistantContext, type BrandOwner } from '../composables/useOrganizationBrand'
import { useCurrentWorkspace } from '../composables/useCurrentWorkspace'
import { useInstalledApps } from '../composables/useInstalledApps'
import { sessionActivity } from '../composables/recordActivity'
import { createWorkspaceAccount, runLogoutHooks } from '../composables/workspaceAccount'
import { apiUrl, appUrl } from '../composables/useAppUrls'
import { useAppearance } from '../composables/useAppearance'
import { useBrowserPush } from '../composables/useBrowserPush'
import { connectLanguageSync, startI18n, t } from '../i18n'
import DsAssistantLauncher from '../components/DsAssistantLauncher.vue'
import DsInbox from '../components/DsInbox.vue'
import DsModal from '../components/DsModal.vue'
import DsIcon from '../components/DsIcon.vue'
import DsAvatar from '../components/DsAvatar.vue'
import DsButton from '../components/DsButton.vue'
import DsWorkspaceBackdrop, { type WorkspaceBrandingConfig } from '../components/DsWorkspaceBackdrop.vue'
import DsAppearanceSwitch from '../components/DsAppearanceSwitch.vue'
import DsLanguagePicker from '../components/DsLanguagePicker.vue'
import DsBrowserPushInvite from '../components/DsBrowserPushInvite.vue'

const unloadedIcons = ref(new Set<string>())
const appPickerIcon = new URL('../assets/app-picker.svg', import.meta.url).href

export interface User {
  first_name: string
  last_name: string
  email: string
  avatar?: string
  avatar_url?: string
}

interface Props {
  assistantContext?: AssistantContext
  user?: User | null
  apps?: AppDefinition[]
  additionalApps?: AppDefinition[]
  excludeAppIds?: string[]
  includeCurrentApp?: boolean
  currentAppId?: string
  brandIconUrl?: string
  workspaceBranding?: WorkspaceBrandingConfig
  frame?: boolean
  settings?: boolean
  settingsActive?: boolean
  centerWidth?: 'search' | 'full'
}

const props = withDefaults(defineProps<Props>(), {
  assistantContext: undefined,
  user: null,
  apps: undefined,
  additionalApps: undefined,
  excludeAppIds: undefined,
  includeCurrentApp: false,
  currentAppId: undefined,
  brandIconUrl: undefined,
  workspaceBranding: undefined,
  frame: false,
  settings: false,
  settingsActive: false,
  centerWidth: 'search'
})

const emit = defineEmits<{
  logout: []
  navigateHome: []
  navigateToApp: [appId: string]
  settings: []
}>()

const isIconifyIcon = (icon: string | undefined): icon is `solar:${string}` | `material-symbols:${string}` =>
  Boolean(icon && (icon.startsWith('solar:') || icon.startsWith('material-symbols:')))

void startI18n()
const layoutConfig = useLayoutConfig()
const appsMenuOpen = ref(false)
const userMenuOpen = ref(false)
const workspace = useCurrentWorkspace()
const inboxOpen = ref(false)
const installed = useInstalledApps()
const inboxClient = computed(() => workspace.current.value && sessionActivity(workspace.current.value, installed.apps.value))
watch(inboxClient, () => { inboxOpen.value = false })
const workspaceName = (owner: { owner_type: string; name: string }) => owner.owner_type === 'user' ? t('Personal') : owner.name
async function chooseWorkspace(key: string) { userMenuOpen.value = false; await workspace.select(key) }

// Account features wait for a Workspace session, so an app whose Workspace API does not answer shows none of them.
const connected = computed(() => Boolean(props.user) && workspace.ready.value)
const hiddenAssistantApps = ['assistant', 'meet', 'mindpad']
const showAssistant = computed(() => connected.value && !hiddenAssistantApps.includes(props.currentAppId ?? ''))

watch(() => props.user ? workspace.key.value : '', key => {
  const [ownerType, ownerId] = key.split(':')
  if (ownerType && ownerId) void installed.load({ owner_type: ownerType, owner_id: ownerId })
  else installed.clear()
}, { immediate: true })

const displayApps = computed(() => withAssistantIdentity(resolveAppSwitcherApps({
  apps: props.apps,
  additionalApps: props.additionalApps,
  installedApps: installed.apps.value,
  excludeAppIds: props.excludeAppIds,
  currentAppId: props.currentAppId,
  includeCurrentApp: props.includeCurrentApp
})))
// The switcher hides the app you are already in, so brand and watermark lookups need the unfiltered list.
const allApps = computed(() => resolveAppSwitcherApps({
  apps: props.apps,
  additionalApps: props.additionalApps,
  installedApps: installed.apps.value,
  includeCurrentApp: true
}))

const resolvedBrandIconUrl = computed(() => {
  if (props.brandIconUrl) return props.brandIconUrl
  if (props.currentAppId) {
    const app = allApps.value.find(a => a.id === props.currentAppId)
    if (app?.icon) return app.icon
  }
  return '/whilesmart-icon.svg'
})

declare global {
  interface Window {
    __DESK_BRANDING__?: WorkspaceBrandingConfig
  }
}

const runtimeBranding = computed(() => typeof window === 'undefined' ? undefined : window.__DESK_BRANDING__)
const account = createWorkspaceAccount()
const workspaceOwner = (): BrandOwner | undefined => {
  const [type, id] = workspace.key.value.split(':')
  return type && id ? { type, id } : undefined
}
const organizationBrand = useOrganizationBrand(() => props.user ? props.assistantContext?.owner ?? workspaceOwner() : undefined, id => account.organizationBrand(id), apiUrl('files'))
watch(() => organizationBrand.resolved.value, setAssistantIdentity, { immediate: true })
const appearance = useAppearance()
watch(() => props.currentAppId, app => appearance.setApp(app), { immediate: true })
watch(connected, signedIn => { if (signedIn) void appearance.connect(account); else appearance.disconnect() }, { immediate: true })
const accountLanguage = {
  load: async () => (await account.language()).language,
  save: async (language: string) => { await account.setLanguage(language) }
}
watch(connected, signedIn => { void connectLanguageSync(signedIn ? accountLanguage : undefined) }, { immediate: true })
const currentAppName = computed(() => props.currentAppId ? allApps.value.find(app => app.id === props.currentAppId)?.name ?? layoutConfig.appName.value : undefined)
// Sends this browser's current push token again when it already has notifications on; it never asks for permission.
const browserPush = useBrowserPush(account)
watch(connected, signedIn => { if (signedIn) void browserPush.check(true) }, { immediate: true })
const settingsUrl = computed(() => `${appUrl('accounts')}/settings/appearance`)
const notificationSettingsUrl = computed(() => `${appUrl('accounts')}/settings/notifications`)
const billingUrl = computed(() => {
  const owner = workspace.current.value
  const consoleUrl = appUrl('console')
  return owner?.owner_type === 'team' ? `${consoleUrl}/org/${encodeURIComponent(owner.owner_id)}/billing` : `${consoleUrl}/billing`
})
const withAssistantIdentity = (apps: AppDefinition[]) => apps.map(app => app.id === 'assistant'
  ? { ...app, name: organizationBrand.resolved.value.assistantName }
  : app)
const resolvedWorkspaceBranding = computed(() => {
  const saved = organizationBrand.resolved.value
  const configured = { ...runtimeBranding.value, ...props.workspaceBranding }
  return {
    ...configured,
    organizationMarkUrl: configured.organizationMarkUrl || saved.logo || undefined,
    organizationName: configured.organizationName || organizationBrand.name.value || undefined
  }
})
const resolvedWorkspaceAppMark = computed(() => {
  const branding = resolvedWorkspaceBranding.value
  if (branding.appMarkUrl) return branding.appMarkUrl
  if (props.currentAppId && branding.appMarks?.[props.currentAppId]) return branding.appMarks[props.currentAppId]
  if (props.currentAppId) return allApps.value.find(app => app.id === props.currentAppId)?.icon
  return undefined
})

const workspaceMarkStyle = computed(() => resolvedWorkspaceBranding.value.showAppMark !== false && resolvedWorkspaceAppMark.value && !isIconifyIcon(resolvedWorkspaceAppMark.value)
  ? { '--ds-workspace-app-mark-image': `url("${resolvedWorkspaceAppMark.value}")` }
  : undefined)

const userName = computed(() => props.user ? `${props.user.first_name} ${props.user.last_name}`.trim() : t('User'))

const leftNavbarItems = computed(() =>
  [...layoutConfig.navbarItems.value]
    .filter(item => item.position === 'left' || !item.position)
    .sort((a, b) => (a.order || 0) - (b.order || 0))
)

const centerNavbarItems = computed(() =>
  [...layoutConfig.navbarItems.value]
    .filter(item => item.position === 'center')
    .sort((a, b) => (a.order || 0) - (b.order || 0))
)

const rightNavbarItems = computed(() =>
  [...layoutConfig.navbarItems.value]
    .filter(item => item.position === 'right')
    .sort((a, b) => (a.order || 0) - (b.order || 0))
)

const handleLogout = async () => {
  userMenuOpen.value = false
  await runLogoutHooks()
  emit('logout')
}

const handleNavigateHome = () => {
  emit('navigateHome')
}

const handleNavigateToApp = (appId: string) => {
  appsMenuOpen.value = false
  if (appId === props.currentAppId) {
    emit('navigateHome')
  } else {
    emit('navigateToApp', appId)
    const target = displayApps.value.find(app => app.id === appId)
    if (target) window.location.href = target.url
  }
}

const closeMenus = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  if (!target.closest('.apps-menu-container')) {
    appsMenuOpen.value = false
  }
  if (!target.closest('.user-menu')) {
    userMenuOpen.value = false
  }
}

watch(() => Boolean(props.user), async signedIn => {
  if (!signedIn || workspace.ready.value || typeof window === 'undefined') return
  try {
    const session = await account.session()
    if (!workspace.ready.value) workspace.initialize(session, account)
  } catch { return }
}, { immediate: true })

onMounted(() => {
  document.addEventListener('click', closeMenus)
})

onUnmounted(() => {
  document.removeEventListener('click', closeMenus)
})
</script>

<template>
  <div class="layout" :style="workspaceMarkStyle">
    <DsWorkspaceBackdrop
      :app-mark-url="resolvedWorkspaceAppMark"
      :organization-mark-url="resolvedWorkspaceBranding.organizationMarkUrl"
      :organization-name="resolvedWorkspaceBranding.organizationName"
      :show-app-mark="false"
      :show-organization-mark="resolvedWorkspaceBranding.showOrganizationMark"
    />
    <nav class="navbar" :class="{ 'navbar--full': centerWidth === 'full' }">
      <div class="navbar-left">
        <a
          :href="layoutConfig.appHomeLink.value"
          class="brand"
          :aria-label="t('{app} home', { app: layoutConfig.appName.value })"
          @click.prevent="handleNavigateHome"
        >
          <DsIcon v-if="isIconifyIcon(resolvedBrandIconUrl)" :name="resolvedBrandIconUrl" class="brand-icon brand-icon--glyph" />
          <img v-else :src="resolvedBrandIconUrl" alt="" class="brand-icon" />
          <span class="brand-text">{{ layoutConfig.appName.value }}</span>
        </a>
        <slot name="navbar-left" />
        <component
          v-for="item in leftNavbarItems"
          :key="item.id"
          :is="item.component"
        />
      </div>

      <div v-if="$slots['navbar-center'] || centerNavbarItems.length > 0" class="navbar-center">
        <slot name="navbar-center" />
        <component
          v-for="item in centerNavbarItems"
          :key="item.id"
          :is="item.component"
        />
      </div>

      <div class="navbar-right">
        <slot name="navbar-right" />
        <component
          v-for="item in rightNavbarItems"
          :key="item.id"
          :is="item.component"
        />

        <button
          v-if="settings"
          type="button"
          class="icon-btn settings-btn"
          :class="{ 'settings-btn--active': settingsActive }"
          :aria-current="settingsActive ? 'page' : undefined"
          :aria-label="t('Settings')"
          :title="t('Settings')"
          @click="emit('settings')"
        >
          <DsIcon name="solar:settings-linear" />
        </button>
        <button v-else class="icon-btn help-btn" :title="t('Support')">
          <DsIcon name="solar:question-circle-linear" />
        </button>

        <div class="apps-menu-container">
          <button
            type="button"
            class="icon-btn apps-btn"
            :class="{ 'apps-btn--open': appsMenuOpen }"
            :aria-expanded="appsMenuOpen"
            :aria-label="t('Whilesmart apps')"
            :title="t('Whilesmart apps')"
            @click.stop="appsMenuOpen = !appsMenuOpen"
          >
            <img :src="appPickerIcon" alt="" class="apps-btn__icon" width="24" height="24" />
          </button>

          <div v-if="appsMenuOpen" class="apps-dropdown">
            <div class="apps-grid">
              <button
                v-for="app in displayApps"
                :key="app.id"
                @click="handleNavigateToApp(app.id)"
                class="app-item"
                :class="{ active: app.id === currentAppId }"
                :title="app.name"
              >
                <div class="app-icon-wrapper">
                  <DsIcon v-if="isIconifyIcon(app.icon)" :name="app.icon" class="app-icon app-icon--glyph" />
                  <DsIcon v-else-if="unloadedIcons.has(app.icon)" name="solar:widget-bold-duotone" class="app-icon app-icon--glyph" />
                  <img v-else :src="app.icon" alt="" class="app-icon" @error="unloadedIcons = new Set(unloadedIcons).add(app.icon)" />
                </div>
                <span class="app-label">{{ app.name }}</span>
              </button>
            </div>
          </div>
        </div>

        <div v-if="user" class="user-menu">
          <button
            class="user-btn"
            :aria-label="t('Account menu')"
            aria-haspopup="true"
            :aria-expanded="userMenuOpen"
            @click.stop="userMenuOpen = !userMenuOpen"
            :title="`${t('Whilesmart Account')}\n${user.email}`"
          >
            <DsAvatar :src="user.avatar_url || user.avatar" :name="userName" />
          </button>

          <div v-if="userMenuOpen" class="user-dropdown">
            <div class="user-dropdown-header">
              <DsAvatar :src="user.avatar_url || user.avatar" :name="userName" size="lg" />
              <div class="user-info">
                <div class="user-full-name">
                  {{ user.first_name }} {{ user.last_name }}
                </div>
                <div class="user-email">{{ user.email }}</div>
              </div>
            </div>
            <div v-if="$slots['user-menu']" class="user-dropdown-section">
              <slot name="user-menu" :close="() => { userMenuOpen = false }" />
            </div>
            <div v-else-if="workspace.ready.value && workspace.owners.value.length > 1" class="user-dropdown-section user-workspaces" role="group" :aria-label="t('Workspace')">
              <span class="user-workspaces__label">{{ t('Workspace') }}</span>
              <button v-for="owner in workspace.owners.value" :key="`${owner.owner_type}:${owner.owner_id}`" type="button" class="user-workspaces__item" :aria-pressed="workspace.key.value === `${owner.owner_type}:${owner.owner_id}`" @click="chooseWorkspace(`${owner.owner_type}:${owner.owner_id}`)">
                <DsIcon :name="owner.owner_type === 'user' ? 'solar:user-bold-duotone' : 'solar:buildings-2-bold-duotone'" />
                <span>{{ workspaceName(owner) }}</span>
                <DsIcon v-if="workspace.key.value === `${owner.owner_type}:${owner.owner_id}`" class="user-workspaces__check" name="solar:check-circle-bold" />
              </button>
              <p v-if="workspace.error.value" class="user-workspaces__error" role="alert">{{ workspace.error.value }}</p>
            </div>
            <div class="user-dropdown-section">
              <DsAppearanceSwitch :app-name="currentAppName" />
              <DsLanguagePicker class="user-language" />
              <a class="user-settings-link" :href="settingsUrl" data-testid="account-settings-link">
                <DsIcon name="solar:settings-linear" />
                <span>{{ t('Appearance and language settings') }}</span>
              </a>
              <a class="user-settings-link" :href="notificationSettingsUrl" data-testid="notification-settings-link">
                <DsIcon name="solar:bell-linear" />
                <span>{{ t('Notification settings') }}</span>
              </a>
              <a class="user-settings-link" :href="billingUrl" data-testid="account-billing-link">
                <DsIcon name="solar:wallet-linear" />
                <span>{{ t('Billing') }}</span>
              </a>
            </div>
            <div class="user-dropdown-actions">
              <DsButton v-if="inboxClient?.records?.length" variant="secondary" full-width @click="userMenuOpen = false; inboxOpen = true">
                {{ t('App inbox') }}
              </DsButton>
              <DsButton variant="secondary" full-width @click="handleNavigateToApp('accounts')">
                {{ t('Manage your Whilesmart Account') }}
              </DsButton>
            </div>
            <div class="user-dropdown-footer">
              <button @click="handleLogout" class="sign-out-btn">{{ t('Sign out') }}</button>
            </div>
          </div>
        </div>
      </div>
    </nav>

    <DsBrowserPushInvite v-if="user && layoutConfig.showPushInvite.value" :status="browserPush.state.status" :busy="browserPush.state.busy" :error="browserPush.state.error" :above-helper="showAssistant" @enable="browserPush.enable" />

    <main :class="['main-content', { 'full-width': frame || layoutConfig.fullWidth.value }]">
      <slot />
    </main>

    <div v-if="showAssistant" class="assistant-corner">
      <DsAssistantLauncher />
    </div>
    <DsModal v-if="user && inboxClient" v-model="inboxOpen" :title="t('App inbox')">
      <DsInbox v-if="inboxOpen" :client="inboxClient" />
    </DsModal>
    <footer v-if="!frame && layoutConfig.showFooter.value" class="footer">
      <div class="footer-links">
        <a :href="legalUrl('privacy')">{{ legalLabels.privacy }}</a>
        <span class="separator">·</span>
        <a :href="legalUrl('terms')">{{ legalLabels.terms }}</a>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  background: var(--ds-shell-ground);
  display: flex;
  flex-direction: column;
  position: relative;
  overflow-x: hidden;
}

.navbar {
  position: sticky;
  top: 0;
  height: var(--ds-navbar-height);
  background: var(--ds-shell-ground);
  display: grid;
  grid-template-columns: minmax(10rem, 1fr) minmax(20rem, var(--ds-header-search-max-width)) minmax(10rem, 1fr);
  gap: clamp(var(--ds-space-3), 2vw, var(--ds-space-6));
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--ds-space-6);
  z-index: var(--ds-z-fixed);
}

.navbar--full {
  grid-template-columns: var(--ds-navbar-start-width, minmax(10rem, auto)) minmax(0, 1fr) auto;
}

.navbar-left {
  grid-column: 1;
  display: flex;
  align-items: center;
  gap: var(--ds-space-3);
}

.navbar-center {
  grid-column: 2;
  display: flex;
  align-items: center;
  gap: var(--ds-space-3);
  width: 100%;
  min-width: 0;
}

.navbar-center > * {
  width: 100%;
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--ds-space-2);
  text-decoration: none;
  color: var(--ds-text-secondary);
  cursor: pointer;
}

.brand-icon {
  width: 2rem;
  height: 2rem;
}

.brand-icon--glyph {
  color: var(--ds-interactive-primary);
}

.brand-text {
  font-size: 1.25rem;
  font-weight: var(--ds-font-semibold);
  letter-spacing: -0.01em;
  color: var(--ds-text-primary);
}

.navbar-right {
  grid-column: 3;
  display: flex;
  align-items: center;
  gap: var(--ds-space-1);
  justify-content: flex-end;
}

.icon-btn {
  background: none;
  border: none;
  padding: var(--ds-space-2);
  border-radius: var(--ds-radius-control);
  font-size: 1.25rem;
  color: var(--ds-text-secondary);
  cursor: pointer;
  transition: background var(--ds-transition-fast);
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  background: var(--ds-shell-hover);
}

.settings-btn--active {
  background: var(--ds-shell-hover);
  color: var(--ds-interactive-primary);
}

.apps-menu-container {
  position: relative;
}

.apps-btn__icon {
  display: block;
  width: 1.5rem;
  height: 1.5rem;
}

.apps-btn--open {
  background: var(--ds-shell-hover);
}

.apps-dropdown {
  position: absolute;
  inset-inline-end: 0;
  top: 100%;
  margin-top: var(--ds-space-2);
  background: var(--ds-bg-elevated);
  border-radius: var(--ds-radius-lg);
  box-shadow: var(--ds-shadow-xl);
  padding: var(--ds-space-3);
  min-width: 21rem;
  z-index: var(--ds-z-dropdown);
  border: 1px solid var(--ds-border-base);
}

.apps-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ds-space-2);
}

.app-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  gap: var(--ds-space-2);
  padding: var(--ds-space-3) var(--ds-space-1);
  background: none;
  border: none;
  border-radius: var(--ds-radius-md);
  cursor: pointer;
  transition: background var(--ds-transition-fast);
}

.app-item:hover {
  background: var(--ds-bg-surface);
}

.app-item.active {
  background: var(--ds-bg-surface);
}

.app-item {
  border-radius: var(--ds-radius-control);
}

.app-icon-wrapper {
  width: 3rem;
  height: 3rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.app-icon {
  width: 2rem;
  height: 2rem;
}

.app-icon--glyph {
  color: var(--ds-interactive-primary);
}

.app-label {
  max-width: 100%;
  overflow: hidden;
  font-size: var(--ds-text-xs);
  color: var(--ds-text-primary);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-menu {
  position: relative;
  margin-inline-start: var(--ds-space-1);
}

.user-btn {
  background: none;
  border: none;
  padding: var(--ds-space-1);
  border-radius: var(--ds-radius-full);
  cursor: pointer;
  transition: box-shadow var(--ds-transition-fast);
}

.user-btn:hover {
  box-shadow: 0 0 0 8px var(--ds-bg-surface);
}


.user-dropdown {
  position: absolute;
  inset-inline-end: 0;
  top: 100%;
  margin-top: var(--ds-space-2);
  background: var(--ds-bg-elevated);
  border-radius: var(--ds-radius-lg);
  box-shadow: var(--ds-shadow-xl);
  min-width: 320px;
  z-index: var(--ds-z-dropdown);
  border: 1px solid var(--ds-border-base);
  overflow: hidden;
}

.user-dropdown-header {
  padding: var(--ds-space-4);
  display: flex;
  align-items: center;
  gap: var(--ds-space-4);
  border-bottom: 1px solid var(--ds-border-base);
}


.user-info {
  flex: 1;
  min-width: 0;
}

.user-full-name {
  font-size: var(--ds-text-base);
  font-weight: var(--ds-font-weight-medium);
  color: var(--ds-text-primary);
  margin-bottom: var(--ds-space-1);
}

.user-email {
  font-size: var(--ds-text-sm);
  color: var(--ds-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-dropdown-section {
  padding: var(--ds-space-3) var(--ds-space-4);
  border-bottom: 1px solid var(--ds-border-base);
}
.user-workspaces { display: grid; gap: 2px; }
.user-language { margin-top: var(--ds-space-2); }
.user-settings-link { display: flex; align-items: center; gap: var(--ds-space-2); margin-top: var(--ds-space-2); padding: var(--ds-space-2); border-radius: var(--ds-radius-md); color: var(--ds-text-secondary); font-size: var(--ds-text-sm); text-decoration: none; }
.user-settings-link:hover, .user-settings-link:focus-visible { background: var(--ds-bg-hover); color: var(--ds-text-primary); }
.user-workspaces__label { padding-bottom: var(--ds-space-1); color: var(--ds-text-secondary); font-size: var(--ds-text-xs); font-weight: var(--ds-font-semibold); }
.user-workspaces__item { display: flex; align-items: center; gap: var(--ds-space-2); width: 100%; padding: var(--ds-space-2); border: 0; border-radius: var(--ds-radius-md); background: transparent; color: var(--ds-text-primary); font: inherit; font-size: var(--ds-text-sm); text-align: start; cursor: pointer; }
.user-workspaces__item:hover { background: var(--ds-bg-hover); }
.user-workspaces__item[aria-pressed="true"] { background: var(--ds-chat-active-bg); font-weight: var(--ds-font-semibold); }
.user-workspaces__item > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.user-workspaces__check { color: var(--ds-interactive-primary); }
.user-workspaces__error { margin: var(--ds-space-1) 0 0; color: var(--ds-status-error-text); font-size: var(--ds-text-xs); }

.user-dropdown-actions {
  padding: var(--ds-space-4);
  border-bottom: 1px solid var(--ds-border-base);
}

.user-dropdown-footer {
  padding: var(--ds-space-4);
}

.sign-out-btn {
  width: 100%;
  background: none;
  border: 1px solid var(--ds-border-strong);
  border-radius: var(--ds-radius-base);
  padding: var(--ds-space-2) var(--ds-space-4);
  font-size: var(--ds-text-sm);
  font-weight: var(--ds-font-weight-medium);
  color: var(--ds-text-primary);
  cursor: pointer;
  transition: all var(--ds-transition-fast);
}

.sign-out-btn:hover {
  background: var(--ds-bg-surface);
}

.assistant-corner {
  position: fixed;
  inset-inline-end: var(--ds-space-4);
  bottom: calc(var(--ds-space-4) + env(safe-area-inset-bottom, 0px));
  z-index: var(--ds-z-fixed);
  border-radius: var(--ds-radius-lg);
  background: var(--ds-bg-elevated);
  box-shadow: var(--ds-elevation-3);
}

.main-content {
  flex: 1;
  max-width: 90rem;
  width: 100%;
  margin: 0 auto;
  padding: var(--ds-space-6);
  padding-bottom: calc(var(--ds-space-6) + var(--ds-assistant-clearance));
  position: relative;
  z-index: 1;
  overflow-x: hidden;
}

.main-content.full-width {
  max-width: 100%;
  padding: 0;
  overflow: hidden;
  position: relative;
  min-height: 0;
}

.footer {
  padding: var(--ds-space-4) var(--ds-space-6);
  background: var(--ds-bg-elevated);
  border-top: 1px solid var(--ds-border-base);
}

.footer-links {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: var(--ds-space-2);
}

.footer-links a {
  font-size: var(--ds-text-xs);
  color: var(--ds-text-secondary);
  text-decoration: none;
}

.footer-links a:hover {
  color: var(--ds-text-primary);
}

.separator {
  color: var(--ds-text-muted);
}

@media (max-width: 768px) {
  .navbar {
    grid-template-columns: auto minmax(10rem, 1fr) auto;
    padding: 0 var(--ds-space-4);
  }

  .brand-text,
  .help-btn {
    display: none;
  }

  .main-content {
    padding: var(--ds-space-4);
  }
}
</style>
