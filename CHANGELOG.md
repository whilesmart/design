# Changelog

All notable changes to the WhileSmart design system are documented in this file.

## [Unreleased]

## [0.3.0] - 2026-12-20

### Added

- `DashboardLayout` carries the current Workspace app shell. Signed in, it reads the person's
  Workspace session and offers the workspace switcher, appearance and language choices,
  links to appearance, notification and billing settings, the app inbox for apps that report
  activity, the invitation to turn on browser notifications, and a corner button that opens
  the Assistant. The app launcher lists every Workspace app and the apps installed in the
  current workspace. These talk to the Workspace API with the browser's Workspace session and
  appear only once that session loads, so an app whose Workspace API does not answer keeps a
  working shell without them.
- `DashboardLayout` takes `assistantContext`, `frame`, `settings` and `settingsActive`, and
  emits `settings`.
- `DashboardLayout` takes `centerWidth`. With `full`, the top bar's centre spans from the start
  column to the account controls, so a view without search can put its title and controls
  there. `--ds-navbar-start-width` sets the start column, for example to the app's sidebar width.
- The footer links to the privacy statement and terms of service.
- `apiUrl()` gives the Workspace API address for accounts, console and files the same way
  `appUrl()` gives an app's address.
- `useCurrentWorkspace`, `useInstalledApps`, `useOrganizationBrand`, `useAppearance` and
  `useBrowserPush`, and the components the shell is built from: `DsInbox`, `DsActivity`,
  `DsAppearanceSwitch`, `DsLanguagePicker`, `DsBrowserPushInvite` and `DsAssistantLauncher`.
- The shell's own text is translated into German, Spanish, French, Italian, Russian, Arabic
  and Simplified Chinese, following the language chosen in any Workspace app.
- `@whilesmart/design/push-sw.js`: the browser notification worker. An app that offers
  browser notifications serves it at `/push-sw.js`.
- `DsSegmented` takes `disabled` and `wrap`, and arrow keys, Home and End move the choice.
- `--ds-shell-ground`, `--ds-shell-hover`, `--ds-assistant-clearance`,
  `--ds-workspace-mark-filter` and `--ds-control-height-sm`, `-md` and `-lg`.
- `DsConfirmDialog`: a yes or no question with a cancel action and one confirm action,
  red when the action cannot be undone. It stays open while its action runs.
- `DsMenuGroup`: a labelled group of menu items.
- Action tokens (`--ds-action-*`) for each button kind in both themes, and `--ds-focus-ring`.
- `DsMenuItem` takes a description line, an `icon` slot for a custom tile, an `end` slot,
  links, and radio or checkbox items.
- `DsModal` takes `busy`, which keeps it open while its action runs.
- `npm run check` measures every action, text and focus colour against the surfaces it
  sits on, in both themes.
- `DsChatQuickActions`: the things a chat can start with, as grouped cards with an icon,
  title and detail, or as pills that wrap or keep to one scrolling row; each takes an area
  colour and the one in use is marked.
- `DsChatThread`: a scrolling conversation that follows new messages for a reader at the
  end and stays put for one reading back.
- `DsChatMessage` takes an `actions` slot under a finished answer.
- `DsChatLayout`: a chat that fills its container, with the conversation history beside it
  on a wide screen and a document opened beside the conversation, which takes the whole
  chat on a narrow one.
- `DsChatHistory`: earlier conversations to pick back up, with a new chat action, the open
  one marked, and delete on hover (always shown on touch).
- `DsChatCanvasCard` and `DsChatCanvas`: a document in a reply as a card, and the panel it
  opens in.
- `DsCalendar`: a month view that always shows six weeks, empty or not, with today, previous
  and next, keyboard movement between days, items tinted by status or area, and "+N more"
  past a set number per day. It reports the date range it shows so the app can load just
  that, and below 560px of width each day shows dots instead of titles.
- A `bar-search` slot on the console bar that keeps a search on the middle of the screen.
- Chat building blocks: a message with a bubble for either side and pending and failed
  states, a question that starts on its recommended option and sends the answer when it
  is confirmed (one answer or several, as cards with detail or as pills, or in one tap),
  a step list for work in progress, a feed of the latest activity, and a composer that
  sends on Enter, grows with its text and offers attachments only when told what can be
  attached.
- A slot at the top of the console rail for the product's primary action.
- `DsBarTitle`: a page's title and subtitle, with an optional status dot, sized to sit in
  the console bar before the search.
- `--ds-accent-fill`, `--ds-accent-fill-strong`, `--ds-accent-ink` and
  `--ds-on-interactive-primary`: a tinted surface, the accent text that reads on it, and
  the text on a primary button, each defined for both themes.
- Brand kit building blocks: `DsColourPalette` (named swatches to copy, or to pick, rename,
  add and remove), `DsAssetSlots` (a slot per asset variant, each shown on the ground it is
  used on, with upload, replace and remove), `DsFontSpecimen` (a family set in its own face)
  and `DsRuleList` (what a brand must and must not do). `--ds-ground-light` and
  `--ds-ground-dark` are the fixed grounds assets are judged on.
- `DsSidebarGroup`: a labelled group of sidebar items.
- `DsButton` takes `to` and navigates as a router link while keeping its look.
- `DsField` and `DsSpotArt` are exported from the package entry.
- `--ds-brand-console-ground` and `--ds-brand-console-page`: a brand can set the fill
  around the boxed console's content area and the content area itself.

### Fixed

- The danger button and error text meet 4.5:1 contrast in both themes. Dark mode gains its
  own status colours instead of reusing the light ones.
- Muted text on dialogs and menus meets 4.5:1 in dark mode, and the dialog border shows.
- A dialog that is open when it first renders gets its backdrop and closes on Escape.
- Date pickers, checkboxes and scrollbars follow the dark theme.
- The chat composer shows focus on its frame, and a host's focus ring no longer draws a box
  inside it.
- The console's create action lines up with the navigation items below it.
- The search box renders on a server whose `navigator` has no `platform`.
- A sidebar item with `to` renders its link with an `href`, so it opens in a new tab and
  works without script.
- Modal, page header and ecosystem strip titles keep their weight in apps whose CSS reset
  flattens headings.
- The create button's chevron stays at its end when the icons slot is empty.
- Info status text meets 4.5:1 on its fill; status text and fill pairs are part of the
  contrast check.
- Dark theme: table headers, primary chips, the active sidebar row, modal and search
  icons, avatars and state panels no longer keep their light tint, and primary buttons
  carry dark text on their light fill.

### Changed for existing installations

`DsModal` no longer takes `icon`; the prop is ignored. The other changes are to defaults.

- Buttons: primary is solid ink (near black in light theme, near white in dark), secondary
  is outlined, ghost is text only, and danger is solid red. Disabled buttons are flat grey
  instead of faded. The brand colour stays for links, selection, the create action and the
  focus ring.
- `DsModal`: the title and footer stay in view and only the body scrolls, and only when its
  content is taller than the space. Opening focuses the first field, or the dialog itself
  when it has none, so Enter never confirms by accident. On a phone the dialog opens from
  the bottom. Stacked dialogs answer only at the top.
- In dark theme `--ds-bg-elevated` is `neutral-800`, the same as `--ds-bg-surface`.
- `DsMenu` renders its list on the body, so a scrolling container cannot clip it, and it
  flips above its trigger near the bottom of the screen. Arrow keys, Home and End move
  between items, Escape returns focus to the trigger, and a menu closes when a dialog
  opens. `label` names the list. Choosing any button or link in the list closes it, and
  containers around the menu hear the choice as a `ds-menu-choose` event. `DsMenuItem`
  emits `select`; a `click` listener still works.

- The selected sidebar item is a light, translucent fill with a thin ring, and its icon tile
  is tinted rather than solid. Areas keep their colours.
- The header search is 10% narrower: `--ds-header-search-max-width` defaults to `36rem`
  rather than `40rem`. In the header it draws a stronger border and darker hint text so it
  holds its edge on a tinted bar.
- `DsCreateButton` uses `--ds-radius-lg` for its outer corners rather than `--ds-radius-xl`.
- The app launcher follows Workspace: Meet, Mail, Drive, Docs, Slides, Calendar, Chat,
  Moments, Account, Assistant, Links, Forms, Tasks and Workflows, then Mindpad, Console and
  Developer. Files is named Drive, and every app icon is the current Workspace icon.
- `appUrl('desk')` is `https://workspace.whilesmart.com` and `appUrl('files')` is
  `https://drive.whilesmart.com` in production.
- `DashboardLayout` sets the page theme from the person's Workspace appearance choice. An app
  that switches the theme itself should drop its own switch and use the one in the account
  menu.
- The shell sits on `--ds-shell-ground` without a bottom border or shadow, and the app
  launcher button is the Workspace app picker.
- `DsSegmented` and its options are semi-square rather than round.
- The workspace backdrop no longer shows the app mark unless asked, and its marks blend with
  the page in both themes.

## [0.2.0] - 2026-09-20

### Changed for existing installations

Nothing was removed from the public API. Three defaults changed.

- Tables are denser. Cells now read `--ds-table-cell-padding`, which defaults to the house
  density of `6px 10px` rather than the previous `~10px 16px`. A host that wants the old
  spacing sets `--ds-brand-table-cell-padding`.
- The sidebar item sits at the same corner radius as a button, `--ds-radius-control`, rather
  than the 14px it alone used. A host that wants the old corner sets
  `--ds-brand-radius-control`.
- `DsSidebar` no longer forces itself full width below 768px. Placement is the caller's, so
  a rail that needs a narrow-screen treatment sets it where it is placed.
- `DsButton` renders `type="button"` unless told otherwise. A button inside a form that
  relied on the browser's implicit `submit` needs `type="submit"` to keep submitting.

### Added

- A brand contract: a host application can carry its own colour ramps, fonts, card radius,
  control radius and table density without overriding anything else.
- Area colours, so a place in the product owns a colour that its navigation, icon tile and
  page accents all share.
- A console shell, dropdown, stat tile, ranking list, labelled trend chart, tabs, menu,
  brand mark, application tag, initials mark, field wrapper and spot illustrations.
- Select, textarea, switch, pagination, page header and complete state primitives for
  administration interfaces.
- Empty and error states carry an illustration instead of a small glyph.
- The contrast test covers every area pair in both themes.

### Fixed

- Pagination rendered nothing, because its button was never imported.
- `DsAvatar` drew its fallback by calling a hosted avatar service with the person's name in
  the URL. The avatar is now drawn in process, so no name leaves the application.
- A chart given a single point drew nothing: a polyline of one point strokes nothing and the
  area collapses to zero width. It draws a marker instead.
- A disabled `DsButton` rendered as an anchor still emitted `click`, since an anchor has no
  native disabled state. It is now guarded like the native button.
- Input, select and textarea each carried their own copy of the label, error and field
  styles, and the input's focus ring was a hard-coded blue that ignored the brand. All three
  now share one field surface.
- The sidebar item and the console navigation item were two implementations of one row, and
  the console shell re-implemented the sidebar. Each is now one component.

## [0.1.0] - 2026-09-04

### Added

- Vue 3 components, layouts, and composables shipped as compiled ES modules with type declarations
- A single stylesheet carrying the design tokens, the base reset, and every component style
- The shared Vite app shell: a pre-mount loading state, crawlable landing page markup, and `llms.txt`
- Design tokens and product mark sources published alongside the bundle, so applications can read and copy them
- Contrast and icon name verification, which fails a release when a text pair drops below 4.5:1 in either theme
