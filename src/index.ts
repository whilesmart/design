import DsProgress from './components/DsProgress.vue'
// Components
import DsButton from './components/DsButton.vue'
import DsInput from './components/DsInput.vue'
import DsCard from './components/DsCard.vue'
import DsChip from './components/DsChip.vue'
import DsToolbar from './components/DsToolbar.vue'
import DsIconButton from './components/DsIconButton.vue'
import DsSegmented from './components/DsSegmented.vue'
import DsCalendar from './components/DsCalendar.vue'
import DsSidebar from './components/DsSidebar.vue'
import DsSidebarItem from './components/DsSidebarItem.vue'
import DsSidebarGroup from './components/DsSidebarGroup.vue'
import DsSearchInput from './components/DsSearchInput.vue'
import DsHeaderSearch from './components/DsHeaderSearch.vue'
import DsAutocompleteInput from './components/DsAutocompleteInput.vue'
import DsTagInput from './components/DsTagInput.vue'
import DsNotFound from './components/DsNotFound.vue'
import DsIcon from './components/DsIcon.vue'
import DsModal from './components/DsModal.vue'
import DsConfirmDialog from './components/DsConfirmDialog.vue'
import DsAvatar from './components/DsAvatar.vue'
import DsDataTable from './components/DsDataTable.vue'
import DsProductLanding from './components/DsProductLanding.vue'
import DsWorkspaceBackdrop from './components/DsWorkspaceBackdrop.vue'
import DsCreateButton from './components/DsCreateButton.vue'
import DsEcosystemStrip from './components/DsEcosystemStrip.vue'
import DsMessageComposer from './components/DsMessageComposer.vue'
import DsConversationContext from './components/DsConversationContext.vue'
import DsThreadPanel from './components/DsThreadPanel.vue'
import DsAgentCard from './components/DsAgentCard.vue'
import DsChannelSidebar from './components/DsChannelSidebar.vue'
import DsPostList from './components/DsPostList.vue'
import DsCommandPalette from './components/DsCommandPalette.vue'
import DsEmojiPicker from './components/DsEmojiPicker.vue'
import DsPresenceDot from './components/DsPresenceDot.vue'
import DsConversationSheet from './components/DsConversationSheet.vue'
import DsTextarea from './components/DsTextarea.vue'
import DsField from './components/DsField.vue'
import DsSpotArt from './components/DsSpotArt.vue'
import DsPageHeader from './components/DsPageHeader.vue'
import DsBarTitle from './components/DsBarTitle.vue'
import DsColourPalette from './components/DsColourPalette.vue'
import DsAssetSlots from './components/DsAssetSlots.vue'
import DsFontSpecimen from './components/DsFontSpecimen.vue'
import DsRuleList from './components/DsRuleList.vue'
import DsStatePanel from './components/DsStatePanel.vue'
import DsSwitch from './components/DsSwitch.vue'
import DsPagination from './components/DsPagination.vue'
import DsConsoleShell from './components/DsConsoleShell.vue'
import DsDropdown from './components/DsDropdown.vue'
import DsLogo from './components/DsLogo.vue'
import DsAppTag from './components/DsAppTag.vue'
import DsStatTile from './components/DsStatTile.vue'
import DsChatMessage from './components/DsChatMessage.vue'
import DsChatQuestion from './components/DsChatQuestion.vue'
import DsChatProgress from './components/DsChatProgress.vue'
import DsChatActivity from './components/DsChatActivity.vue'
import DsChatComposer from './components/DsChatComposer.vue'
import DsChatQuickActions from './components/DsChatQuickActions.vue'
import DsChatThread from './components/DsChatThread.vue'
import DsChatLayout from './components/DsChatLayout.vue'
import DsChatHistory from './components/DsChatHistory.vue'
import DsChatCanvas from './components/DsChatCanvas.vue'
import DsChatCanvasCard from './components/DsChatCanvasCard.vue'
import DsRankingList from './components/DsRankingList.vue'
import DsTrendChart from './components/DsTrendChart.vue'
import DsMenu from './components/DsMenu.vue'
import DsPageHero from './components/DsPageHero.vue'
import DsMenuItem from './components/DsMenuItem.vue'
import DsMenuGroup from './components/DsMenuGroup.vue'
import DsMenuSeparator from './components/DsMenuSeparator.vue'
import DsAccountMenu from './components/DsAccountMenu.vue'
import DsWorkspaceMenu from './components/DsWorkspaceMenu.vue'
import DsTabs from './components/DsTabs.vue'
import DsInbox from './components/DsInbox.vue'
import DsActivity from './components/DsActivity.vue'
import DsAppearanceSwitch from './components/DsAppearanceSwitch.vue'
import DsLanguagePicker from './components/DsLanguagePicker.vue'
import DsBrowserPushInvite from './components/DsBrowserPushInvite.vue'
import DsAssistantLauncher from './components/DsAssistantLauncher.vue'

// Layouts
import ConsoleLayout from './layouts/ConsoleLayout.vue'
import DashboardLayout from './layouts/DashboardLayout.vue'
import PublicLayout from './layouts/PublicLayout.vue'

// Composables
export { useLayoutConfig, type NavbarItem } from './composables/useLayoutConfig'
export { useAppSwitcher, resolveAppSwitcherApps, type AppDefinition, type AppSwitcherOptions } from './composables/useAppSwitcher'
export { apiUrl, appUrl, conversationUrl, isLocalHostname, type ConversationLaunchOptions, type WhileSmartApp, type WorkspaceApi } from './composables/useAppUrls'
export { appIcons, appIconUrl } from './assets/app-icons'
export { useCurrentWorkspace } from './composables/useCurrentWorkspace'
export { useInstalledApps, installedAppDefinition, type InstalledLauncherEntry, type WorkspaceRef } from './composables/useInstalledApps'
export { sessionActivity, useRecordFeed, type ActivityClient, type ActivitySource } from './composables/recordActivity'
export { useOrganizationBrand, useAssistantIdentity, openAssistant, type AssistantContext, type AssistantResource, type BrandOwner, type OrganizationBrand } from './composables/useOrganizationBrand'
export { useAppearance, type AppearanceClient, type AppearanceScope, type ResolvedTheme } from './composables/useAppearance'
export { useBrowserPush, type BrowserPushClient, type BrowserPushState } from './composables/useBrowserPush'
export { createWorkspaceAccount, beforeLogout, WorkspaceRequestError, type WorkspaceAccountClient, type WorkspaceOwner, type WorkspaceSession, type ThemeChoice } from './composables/workspaceAccount'
export { LANGUAGES, currentLanguage, setLanguage, t as translateShell, type LanguageCode } from './i18n'
export { legalUrl, type LegalPage } from './legal'
export { areaColors, areaStyle, type AreaColor } from './areas'
export { railCollapsedKey } from './rail'
export {
  dateKey,
  monthGrid,
  monthKey,
  monthRange,
  shiftMonth,
  weekdayLabels,
  type CalendarDay,
  type CalendarEvent,
  type CalendarTone,
} from './calendar'
export { resolveEcosystemApps, whileSmartEcosystemApps, type EcosystemApp } from './ecosystem'
export { useConversationSheet, buildSheetRows, sheetKey, type SheetPost } from './composables/useConversationSheet'

// Component exports
export {
  DsProgress,
  DsButton,
  DsInput,
  DsCard,
  DsChip,
  DsToolbar,
  DsIconButton,
  DsSidebar,
  DsSidebarItem,
  DsSidebarGroup,
  DsSearchInput,
  DsSegmented,
  DsCalendar,
  DsHeaderSearch,
  DsAutocompleteInput,
  DsTagInput,
  DsNotFound,
  DsIcon,
  DsModal,
  DsConfirmDialog,
  DsAvatar,
  DsDataTable,
  DsProductLanding,
  DsWorkspaceBackdrop,
  DsCreateButton,
  DsEcosystemStrip,
  DsMessageComposer,
  DsConversationContext,
  DsThreadPanel,
  DsAgentCard,
  DsChannelSidebar,
  DsPostList,
  DsCommandPalette,
  DsEmojiPicker,
  DsPresenceDot,
  DsConversationSheet,
  DsTextarea,
  DsField,
  DsSpotArt,
  DsPageHeader,
  DsBarTitle,
  DsColourPalette,
  DsAssetSlots,
  DsFontSpecimen,
  DsRuleList,
  DsStatePanel,
  DsSwitch,
  DsPagination,
  DsConsoleShell,
  DsDropdown,
  DsLogo,
  DsAppTag,
  DsStatTile,
  DsChatMessage,
  DsChatQuestion,
  DsChatProgress,
  DsChatActivity,
  DsChatComposer,
  DsChatQuickActions,
  DsChatThread,
  DsChatLayout,
  DsChatHistory,
  DsChatCanvas,
  DsChatCanvasCard,
  DsRankingList,
  DsTrendChart,
  DsMenu,
  DsMenuItem,
  DsMenuGroup,
  DsPageHero,
  DsMenuSeparator,
  DsAccountMenu,
  DsWorkspaceMenu,
  DsTabs,
  DsInbox,
  DsActivity,
  DsAppearanceSwitch,
  DsLanguagePicker,
  DsBrowserPushInvite,
  DsAssistantLauncher,
}
export { ConsoleLayout, DashboardLayout, PublicLayout }

// Type re-exports from components
export * from './components/DsButton.vue'
export * from './components/DsInput.vue'
export * from './components/DsCard.vue'
export type { SearchFilterOption, SearchProvider, SearchSuggestion } from './components/DsSearchInput.vue'
export type { TagInputValue } from './components/DsTagInput.vue'
export type { DataTableColumn } from './components/DsDataTable.vue'
export type { WorkspaceOption } from './components/workspaceMenu'
export type { ProductLandingItem, ProductLandingSpecimen } from './components/DsProductLanding.vue'
export type { WorkspaceBrandingConfig } from './components/DsWorkspaceBackdrop.vue'
export type { ConversationParticipant, ConversationContextItem } from './components/DsConversationContext.vue'
export type { ChatAgent } from './components/DsAgentCard.vue'
export type { ChannelRow, ChannelCategory } from './components/DsChannelSidebar.vue'
export type { PostRowView, PostAuthor, PostReaction } from './components/DsPostList.vue'
export type { CommandPaletteItem } from './components/DsCommandPalette.vue'
export type { PresenceStatus } from './components/DsPresenceDot.vue'
export type { ConversationSheetTarget } from './components/DsConversationSheet.vue'
export type { RankingRow } from './components/DsRankingList.vue'
export type { TrendPoint, PlottedPoint } from './charts'
export type { TabOption } from './components/DsTabs.vue'
export type { User as DashboardUser } from './layouts/DashboardLayout.vue'
export type { BarTitleTone } from './components/DsBarTitle.vue'
export type { PaletteColour } from './components/DsColourPalette.vue'
export type { AssetSlot } from './components/DsAssetSlots.vue'
export type { Rule as BrandRule } from './components/DsRuleList.vue'
export type { SpotArtName } from './components/DsSpotArt.vue'
export type { DropdownOption } from './components/DsDropdown.vue'
export type { ChatOption } from './components/DsChatQuestion.vue'
export type { ChatStep } from './components/DsChatProgress.vue'
export type { ChatActivityItem } from './components/DsChatActivity.vue'
export type { ChatFileType, ChatSend } from './components/DsChatComposer.vue'
export type { ChatQuickAction } from './components/DsChatQuickActions.vue'
export type { ChatHistoryItem } from './components/DsChatHistory.vue'

export { DsViewerFrame, DsViewerContent, DsPreviewFrame } from './viewer'
export { createPreviewDocument } from './preview-document'
export { generatedAvatar } from './avatar'
