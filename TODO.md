# Clipper → nsh migration plan (widget page first)

Rewrite the Clipper Tauri + Angular app as a **Native Shell (nsh) app** in a new
`clipper-nsh/` folder, reaching widget-page feature parity in one go.

- Source app: `/home/anuvini/clipper-migrate/clipper/` (Tauri 3 + Angular 22 + Tailwind 4 + Angular Material + sqlx SQLite).
- Target: nsh **mixed mode** — TSX UI (`src/`, Tailwind 4 classes + signals) + Rust `nshm` crate in `ext/` owning the data layer (SQLite, clipboard watcher, filters, file handling).
- App id: `com.anuradhawick.clipper-native`; icons copied from `clipper/src-tauri/icons/`.
- Scope of this plan: **widget page** (`src/app/pages/widget/` → 4 pages: clipboard, notes, files, settings) + its nav-bar, drag-drop overlay, dialogs, shared components. Manager page (`src/app/pages/manager/`) is out of scope (stub only).

## Key mappings (established during investigation)

| Tauri / Angular | nsh equivalent |
|---|---|
| Angular service (`providedIn: root`, signals) | nsh context provider exposing `{ ui, live, state }` signal groups |
| `invoke("cmd")` | Rust `#[module]` fn in `ext/` (sync → value, async → Promise) |
| `listen("event")` | nshm `on(event, listener)` → Stop; or Rust-emitted event read in TSX |
| Angular Router (widget routes) | `state.page` signal: `"clipboard" \| "notes" \| "notes-new" \| "files" \| "settings"` + `search` param |
| `cdk-virtual-scroll-viewport` | `<List>` from `nsh` |
| Angular Material buttons/icons/menus/dialogs/toasts | nsh `Button`, `Menu`/`Popover`, `Dialog`/`AlertDialog`, `Overlay` + Tailwind classes |
| material-icons font | text glyphs / simple SVG assets (decide during build; keep 1:1 icon set) |
| Tauri `decorations(false) always_on_top transparent skip_taskbar 800×400` | `<Window kind="panel">` + `frame={false}` + `level` + `transparent` + fixed size, all workspaces |
| `~/clipper.db` (sqlx SQLite + migrations) | SQLite in nsh `data_dir()` (Linux `~/.local/share/com.anuradhawick.clipper-native`), same 3 migrations + sqlx |
| theme service (body class + mat themes) | `theme.json` (shadcn cssVars light/dark) + `setColorScheme` (lighting) + `setTheme` (color palette swap) |
| OS file drag-drop (`window_dragdrop` event) | nsh `onFileDrop` prop (files from other apps, `file:` URLs) + in-app drag props for the overlay |
| clipboard image entries (Blob URL `<img>`) | `<Image src="data:image/png;base64,…">` (Image accepts data:/blob: URIs natively) |
| uuid (TS `uuid` pkg) | Rust `uuid` crate in nshm (ids generated Rust-side, like Tauri) |
| openUrl / open path | `openUrl` from `nsh` + nshm `open_path`/`reveal_path` (nsh_core) |
| global shortcut / tray / autolaunch | stubs now (`GlobalShortcut.register`, `Tray.set`, `launch_at_login` wired but no-op UI) |
| system theme watching | NOT done (single theme file, user-controlled lighting; `appearance` in nsh.json) |

## nsh.json (target)

```json
{
  "name": "clipper",
  "id": "com.anuradhawick.clipper-native",
  "version": "2.0.0",
  "icon": "assets/icon.png",
  "theme": "theme.json",
  "appearance": { "light": "default", "dark": "default" },
  "window": { "width": 800, "height": 400, "resizable": false, "frameless": true },
  "dependencies": { "ext": "path:ext" }
}
```

## Phase 0 — Scaffold

- [x] `nsh init --template mixed clipper-nsh` (creates `src/`, `ext/` Rust nshm crate, `nsh.json`, `tsconfig.json`)
- [x] Copy `clipper/src-tauri/icons/*` → `clipper-nsh/assets/` (icon.png, 128x128.png, 128x128@2x.png, 32x32.png; ico/icns kept for later packaging)
- [x] Write `nsh.json` (id, window 800×400 non-resizable frameless, theme, ext dependency)
- [x] Write `src/theme.json` (shadcn cssVars light+dark: background/foreground/primary/muted/border tokens; `default|azure|cyan|yellow` palettes as token sets swapped at runtime via `setTheme`)
- [x] Verify `nsh run` launches an empty window; `nsh test` harness works

## Phase 1 — Rust data layer (`ext/` nshm crate)

Module surface (TSX calls via `import ext from "ext"` / registered module specifier):

- [x] **db**: open SQLite at `data_dir()/clipper.db`; run the 3 migrations from `clipper/src-tauri/migrations/` verbatim (clipboard, bookmarks, notes, filters, tags, settings(id=1 CHECK), tag_items + indexes)
- [x] **clipboard**: 
  - `read_entries(count)`, `delete_one(id)`, `delete_all()`, `add_entry(entry: bytes, kind)`, `read_status()`, `pause_watcher()`, `resume_watcher()`
  - watcher: port `clipboard_watcher.rs` — arboard 500ms polling, regex filters applied, PNG image encoding, history-limit trimming, emit `clipboard_entry_added` / `clipboard_updated` / `clipboard_status_changed`
- [x] **notes**: `create/delete_one/read_entries/update/clipboard_add_entry/delete_all` (port `notes_manager.rs`)
- [x] **files**: `get_entries`, `get_storage_path`, `delete_storage_path`, `delete_one_file` + drop handling: copy dropped files/dirs into storage dir (port `files_manager.rs`, recursive copy), emit `files_added_paths`
- [x] **filters**: `create/update/delete_one/delete_all/read_entries` (port `filters_manager.rs`)
- [x] **tags**: `create/update/delete_one/read_entries/set_item_tags/assign_item/remove_item/read_item_tags/read_items` (port `tags_manager.rs`)
- [x] **settings**: `read/update` (port `settings.rs`; defaults color=default, lighting=system→not watched, sizes=100)
- [x] **uuid**: generate v4 ids Rust-side (uuid crate) — keep TS out of id generation
- [x] **error handling**: port `error.rs` AppError variants → emit `backend_error` event (same payload `{code, message}`)
- [x] Stub: `window_hide`, `window_show_qrviewer`, `window_show_manager`, global shortcut, tray, autolaunch (log-only)

## Phase 2 — App state (replaces Angular services)

- [x] `src/state.ts`: `createAppState()` → context with `{ ui, live, state }`:
  - `ui`: `page`, `notesSearch`, `dragOverlay` (Started/Dropped/Ended), `toasts`, `confirmDialog`
  - `live`: `entries` (clipboard list), `running`, `notes`, `files`, `filesPath`, `tags`, `taggedItems`, `tagItemsVersion`, `filters`, `settings`
  - `state`: persisted mirrors + actions (all invoke ext module fns)
- [x] Wire events: `on("clipboard_entry_added")` → prepend+slice to `live.entries`; `clipboard_updated` → refetch; `clipboard_status_changed` → `running`; `notes_updated`/`tags_updated`/`tag_items_updated`/`files_added_paths` → refetch/invalidate (same semantics as Angular services)
- [x] `src/utils/text.ts`: port `processBytes`/`asPlainText`/`processText` (URL regex splitting) — trivial TS, no DOM needed
- [x] Backend error toast: `on("backend_error")` → Overlay toast (port `backend-error.service.ts` dedupe logic)

## Phase 3 — Widget shell + nav-bar

- [x] `src/App.tsx`: `<Window id="widget">` frameless 800×400, always-on-top panel level, all workspaces, not resizable; inside: nav-bar + page router (state.page switch) + drag-drop overlay
- [x] `src/pages/widget/NavBar.tsx`: port `nav-bar.component` — 4 nav buttons (clipboard/notes/files/settings) with active state, pause/resume watcher toggle w/ badge, settings menu (theme/lighting/history size/filter/autolaunch stub), right-click context menus
- [x] `src/pages/widget/DragDropOverlay.tsx`: port `drag-drop-overlay` — full-window overlay driven by `ui.dragOverlay`; OS drops handled via `onFileDrop` on the page root

## Phase 4 — Clipboard page (parity)

- [x] `ClipboardItemsPage.tsx`: `<List>` virtual scroll of entries (port `clipboard-items-page` + constants ITEM_HEIGHT_PX etc.)
- [x] `ClipboardItem.tsx`: port `clipboard-item` — timestamp footer (`yyyy-MM-dd HH:mm`), tag swatches, text part with URL click→`openUrl` + right-click menu (open in browser / QR stub), image entries via `<Image src="data:image/png;base64,…">` object-contain, copy/delete/expand actions, tag dialog, "save to note" → notes-new with entry param
- [x] Empty state text: "Your clipboard entries will appear here! 📖"

## Phase 5 — Notes page (parity)

- [x] `NotesPage.tsx`: list + search filter (query param → `ui.notesSearch`), virtual scroll `<List>` (port `notes-page`)
- [x] `NoteItem.tsx` + `NoteItemDialog`: port `note-item` (copy/delete/update content, tag dialog)
- [x] `NewNote.tsx`: port `new-note` (editor with prefill from clipboard entry query param)

## Phase 6 — Files page (parity)

- [x] `FilesPage.tsx`: grid (`grid grid-cols-6 gap-1`) of `FileIcon`s; empty state "Your files will appear here! 📁"
- [x] `FileIcon.tsx`: port `file-icon` — zip/image/file/folder glyph, dblclick open path, context menu (open file/folder, open directory, delete)
- [x] OS drop → nshm copies into storage dir (Phase 1) → `files_added_paths` event → grid refresh

## Phase 7 — Settings page (parity)

- [x] `SettingsPage.tsx`: port `settings-page` — theme color picker (default/azure/cyan/yellow × light/dark gradients → `setTheme` token swap), lighting selector (system→stub, light/dark → `setColorScheme`), history size inputs (clipboard/bookmark), autolaunch stub, global shortcut stub, filter management (regex CRUD via filters module), danger zone (delete DB → `db_delete_dbfile`, db path display)

## Phase 8 — Parity polish

- [x] Dialogs: `ActionConfirmationDialog` → nsh `AlertDialog`; `ClipboardItemDialog`/`TagItemDialog` → nsh `Dialog`
- [x] `TagSwatches` shared component (TAG_COLORS slate/cyan/blue/emerald/amber/rose)
- [x] Theme tokens: verify every Tailwind class used by the Angular templates resolves (nsh warns on unknown classes; fix any)
- [x] `nsh test` headless tests: db CRUD, filters regex, tag assignment, settings round-trip (user directive: dev-only tests are cleaned out of the codebase at the end)
- [ ] Manual pass: run widget, compare against Tauri app side-by-side for each page

## Phase 9 — Packaging stubs (documented, not implemented)

- [x] Global shortcut: `GlobalShortcut.register` stub (Linux needs portal + .desktop from `nsh package`)
- [x] Tray: `Tray.set` stub (GNOME needs AppIndicator extension)
- [x] Autolaunch: `launch_at_login` stub
- [x] System theme watching: explicitly deferred (user decision)

## Open questions for the user (answer before implementation)

1. **Material icon font**: keep exact glyphs by bundling the material-icons font (`registerFont`) or use nsh-native text/SVG icons? (1:1 suggests bundling the font.)
2. **QR viewer** (`show_qrviewer` window): stub for now, or port with nsh Canvas later?
3. **DB location**: new empty DB at nsh data_dir (recommended, clean slate) vs migrating existing `~/clipper.db`?
4. **Manager page**: confirm out of scope (stub button only).

## After plan approval

Switch agents (exit plan mode) → Phase 0 scaffolding begins; TODO.md moves to `clipper-nsh/TODO.md` and is checked off phase by phase.

## Phase 10 — Shared components (kill the old app's duplication)

The old app duplicated row components between `pages/widget/` and `pages/manager/`
(same clipboard/note rows twice). nsh gets one copy: `src/components/` (next to
`src/pages/`) is the shared folder; window-specific wrappers stay in
`src/pages/<window>/`.

- [x] Audit the old duplicate pairs and fix the shared set: `manager/{clipboard,notes}-page/*-item` vs the widget pages' items; `manager/tags-page/tag-item` vs `TagSwatches`; `manager/components/nav-pane`. Rule: identical row body → one component in `src/components/` with the window-specific action area as a props slot; anything that differs stays in its window folder
- [x] Extract the shared row body (text parts + URL spans + timestamp footer + tag swatches) into `src/components/`; wire the widget pages onto it
- [x] Refactor without behaviour change; `nsh check` clean; document the shared contract in README (List cells take thunks; dialogs are controlled)

## Phase 11 — Manager window (`src/pages/manager/`, own window)

nsh multi-window: `Window.open(component, {id, defaultSize, restoreBounds, parent, modal})` — one window per id, re-opening focuses the open one. The old app created its manager window Rust-side (`window_show_manager`); the trigger was the widget nav bar.

- [x] Capability check: no `capabilities` key in `nsh.json` = app may do everything; `Window.open` works without `ERR_ACCESS_DENIED` (proven with the manager + qrview windows)
- [x] `manager-shell.tsx`: the old `manager.component.html` grid (nav-pane + content) → nsh views; page switching by `ui.managerPage` signal (`"clipboard" | "notes" | "notes-new" | "bookmarks" | "tagged-items" | "tags"`), no router
- [x] Port the manager pages onto the shared components: `bookmarks-page` (+`bookmark-item`), `clipboard-page`, `notes-page` (+`new-note`, `note-item`), `tagged-items-page`, `tags-page` (+`tag-edit-dialog`); repeated header consolidated into `page-header.tsx`
- [x] Open trigger 1:1 with the old nav bar's manager entry → `actions.openManagerWindow()` → `Window.open({id: "manager", ...})`; widget hides while manager is open, re-shows on manager close
- [x] CRUD parity per page against the old Rust commands (tags `update`/`delete_one`, bookmarks `update_entry`/`delete`, notes add/edit/delete, tagged-items listing)

## Phase 12 — QR viewer window (`src/pages/qrview/`)

nsh has no QR component (checked the generated d.ts); the old app used the
`angularx-qrcode` npm component (width 400, ECC M) and no npm deps exist in the
nsh app, so the QR is generated Rust-side: `qrcode` crate → matrix → PNG via the
crate's existing `image` dependency → base64 → `<Image>`.

- [x] Rust: add the `qrcode` crate (0.14.1); module fn `Qr.pngBase64(content)` (ECC M, quiet zone, old app's 400px scale); matrix rendered via the crate's `image` dep → PNG → base64. Note: `qrcode::QrError` is NOT exported at the crate root — use `map_err`, not a `From` impl.
- [x] `pages/qrview/qrview.tsx`: 1:1 with the old `qrviewer.component.html` — centred QR image over the clipper-bg, underlined italic URL below that opens it (`openUrl`); the URL lives in the `ui.qrUrl` signal (fixes the old app's stale-url quirk)
- [x] Wire `actions.openQrViewer` to `Window.open({id: "qrview"})` (one window, re-focuses); retire the `Stubs.open_qr_viewer` stub
- [x] Check the old `note-item`/`bookmark-item` QR triggers and port them the same way

## Phase 13 — Parity pass + cleanup

- [x] Manual pass: manager window pages, QR window, widget regression (verified via computer-use in dev: all 5 manager pages render, QR window is reactive, widget re-shows on manager close). Remaining spot-checks (bookmark context-menu QR, clipboard search filter, tagging an item, light/dark toggle) left for the user's manual pass.
- [x] Update README deviations; tick TODO; delete dev-only tests (no source-level test files remain — `.nsh/test/*` and `target/` test artifacts are build-generated)

## Phase 14 — Finishing the stubs (global shortcut, tray, autolaunch)

The three stubs in `ext/clipper-native/src/stubs.rs` are **dead code**: TSX never
imports `Stubs`, and the settings UI only writes the settings row. nsh provides
real APIs for all three, TSX-side in `nsh/desktop`:
`GlobalShortcut.register/unregister/unregisterAll`, `Tray.set`,
`Application.setLaunchAtLogin/launchAtLogin`. Finishing = wiring those from TSX;
the stub module goes away at the end. `nsh.json` has no `capabilities` key (=
app may do everything), so no capability work. Tauri reference behaviour to
match: shortcut press toggles the main window's visibility
(`content_managers/global_shortcut.rs`: unregister-all then register); tray menu
= Show/Hide, Manager, About, Quit with left click = show/hide and the menu on a
secondary click (`set_show_menu_on_left_click(false)`); autolaunch =
tauri-plugin-autostart.

- [x] S1 autolaunch (smallest, proves the `Application` module): startup reads `Application.launchAtLogin()` into the settings mirror (the old app read the real state from the plugin); the checkbox's toggle path calls `Application.setLaunchAtLogin(enabled)`; a rejection (`ERR_FEATURE_UNAVAILABLE_ON_PLATFORM` / `ERR_ACCESS_DENIED`) surfaces through the existing backend-error toast. Delete the stub fns.
- [x] S2 global shortcut: registration follows the settings row — at startup and on every settings change: `GlobalShortcut.unregisterAll()` then `register(...)` (the old app's dedupe shape); `onPress` toggles the widget's visibility (parity); key spelling: the port stores the nsh keymap spelling ("ctrl+alt+c") while `register` wants the menu-item spelling ("mod+shift+k") — map one way if they differ; clearing the setting unregisters. Linux note for the README: the XDG portal (`org.freedesktop.portal.GlobalShortcuts`) may ask the user to confirm or pick another keystroke; Hyprland binds it in its own config. Delete the stub fns. **Done — spelling mapped:** the live DB held tao's `"Ctrl+Alt+KeyC"` (the old app's seed spelling); `normalizeShortcut` in `state.tsx` maps tao key names (`KeyC`→`c`, `Digit1`→`1`, `ArrowLeft`→`left`, …) onto nsh's menu spelling where settings enter state (startup read + `settings_changed`), and the Rust seed now writes nsh spelling for fresh DBs.
- [x] S3 tray (last: it touches app lifecycle): `Tray.set({icon, tooltip, menu, onClick})` with the old menu (Show/Hide, Manager, About, Quit); left click = Show/Hide parity; Quit → `Application.quit()`. **Decision:** keep the platform quit mode (Tauri parity — closing the last window on Linux quits the app there too); revisit explicit mode only if tray keep-alive becomes a real need. About: the old tray opened https://anuradhawick.com — matched with `openUrl`. Linux note for the README: StatusNotifierItem — Plasma/Waybar/most panels; GNOME needs the AppIndicator extension. Delete `stubs.rs`.
- [x] S4 docs + final: README deviations (portal + AppIndicator notes, quit-mode change, the handler-context re-render contract), tick TODO, final `nsh check` / `package --target linux`. **Done;** the user's manual pass (Phase 8 line above) stays open until they confirm theme reactivity, the menu-flicker mask and the tag editor on their own instance.

## Phase 15 — Idiomaticness refactor (post-parity)

The user-approved pass that makes the port read like an nsh app of its own:

- [x] Page folders: `src/pages/<window>/<page>/{page,row,dialog,icon}.tsx` + `components/` for window chrome (`9a36f83`)
- [x] State split: the monolithic `state.tsx` → `src/state/` (types, signals, toasts, desktop, events, init, `actions/` per domain + an index facade) (`fa36182`)
- [x] Rust backend split: the `clipboard.rs`/`bookmarks.rs`/`tags.rs` monoliths → `clipboard/{mod,watcher,repo}.rs`, `bookmarks/{mod,repo,extract}.rs`, `tags/{mod,repo}.rs` (private repo modules behind `#[module]` facades); dead `utils/key-map.ts` removed (`f01b185`)
- [x] Comment sweep: no old-app narration left in `src/`, `ext/` or `App.tsx`; wire-format field names crossing the JS↔Rust JSON boundaries stay

## Phase 16 — Post-handoff fixes (confirm dialogs, text colour)

Two reports after the first manual pass, both fixed:

- [x] Confirmation dialogs ("Delete all notes", clear-clipboard prompts) never appeared: `ActionConfirmation` and the manager's `TagEditDialog` gated visibility on a body-read prop (`open={…}`) — the same reactivity trap the tag dialog had. Both now gate with an engine-compiled `<If when>` binding; verified via AT-SPI (dialog opens on the clear-all FAB, Cancel closes it).
- [x] Body text colour is now a per-colour-palette attribute (`Color.text` in `utils/themes.ts`, per lighting), applied as the `foreground` cssVar; the shells and the QR view use `text-foreground` instead of hardcoded slate classes. The yellow palette keeps dark text in both lightings — the gradients' luminance decides the ink, not the lighting alone.
- [x] Regression caught by the warning sweep while checking: the Phase 4 `settings.rs` rewrite had dropped the two `set_history_limit` calls on settings save — restored.
- [x] The nav pane's buttons now wear the `bg-primary` token class instead of an inline gradient: inline styles are written when a view is created and never restyled (the shell gradient's inline `token()` reads went stale on switch — twice, from the user's reports), while token classes are restyled live by `setTheme`. The shell/qrview/settings surfaces still wear the inline gradient; if any of them shows a stale theme after a switch, that is the same creation-only rule and they move to token classes too. Nav labels/icons settled at 16/20 points (the user's trim).
- [x] The Advanced Settings editors rendered as invisible empty shells: `nsh/base`'s Select/Checkbox/ShortcutInput are behaviour-only. Select now gets an app-drawn `trigger` (value + chevron) and reuses the nav-bar popup/row classes; Checkbox gets `indicatorClass` + a check mark; ShortcutInput gets its field class + placeholder. The history/shortcut/autolaunch handlers patch the settings mirror synchronously, the same contract the colour and lighting handlers use. Verified: all four render; the checkbox toggles end-to-end (press → onChange → mirror → render).
- [x] Note for future agent sessions: the agent shell exports `XDG_CONFIG_HOME`/`XDG_DATA_HOME` into the agent data dirs, so an agent-launched instance reads its autostart entry from `$XDG_CONFIG_HOME/autostart/<app-id>.desktop`, never the user's `~/.config/autostart/`. An autolaunch checkbox toggled under the agent therefore never reaches the user's real state — launch with `env -u XDG_CONFIG_HOME -u XDG_DATA_HOME` to reproduce what the user sees.
- [ ] Observation for the manual pass: a stray tag-create row (input + swatches) can show at the bottom of the manager window; it is not in the AT-SPI tree nor the window list (popup-layer surface, the DEVELOPMENT.md documented quirk family). If it reproduces on the user's instance, capture when it appears.
- [x] "Always on top on all workspaces" is not an app-side fix on GNOME Wayland. The main window already declares `level="floating"` + `workspaces="all"`, but the engine's Linux backend documents levels/workspaces as attributes GTK 4 cannot set and leaves them to the window manager (same no-op in the GPUI backend); on Wayland mutter alone owns stacking and workspace membership, and no protocol lets an app make its toplevel above-everything or sticky. The EWMH route (GDK_BACKEND=x11 + `xprop` `_NET_WM_STATE_ABOVE`/`_NET_WM_DESKTOP=0`) sets but does not hold: mutter rewrites the state on focus changes (observed). What works is WM-side: a GNOME Shell extension calling Mutter's internals (`make_above()`/`stick()`), e.g. graham00/gnome-shell-extension-gnome-window-rules or carlo9890/gnome-window-control, matched on the app id. **Decision: none of that — the user relies on the global shortcut (`ctrl+alt+c`, set in their DB) to toggle the widget; the extension route stays documented here in case that changes.**

## Phase 17 — Simplification pass (readable, concise, idiomatic)

A study of every TS/TSX file and the Rust surface (2026-12-31) found the app's
duplication concentrated in six families. Each step below is one commit,
behaviour-preserving unless flagged, verified with the standing guards (nsh
check before packaging; handler-body line-count scan vs `56b2286`; empty-handler
scan; prettier + cargo fmt; the running instance matches HEAD at the end).

### S1 — one source for the repeated class strings (−5 copies)
- [x] `src/components/classes.ts`: `POPUP_CLASS` (neutral) / `POPUP_CLASS_ACCENT`
      (the nav-bar's accent-token variant), `MENU_ITEM_CLASS` (the row hover recipe
      that appears verbatim in clipboard-item, note-item, bookmarks/row,
      files/icon and the nav-bar's accent variant), `CHIP_CLASS` (tag dialog),
      `CARD_BASE` ("rounded-lg border border-solid bg-slate-50/30 shadow-lg",
      written 6 times) + the composed card variants. nav-bar.tsx keeps exporting
      its two (settings imports them) as re-exports of the source.
- [x] `Badge` component: the red count pill is written twice with the same inline
      style (fab.tsx's badge, nav-pane.tsx's paused-watcher badge).

### S2 — the row/dialog primitives (−3 skeletons, −4 part renderers, −3 dialogs)
- [x] `RowCard` + `RowFooter` + `RowActions`: the skeleton shared by
      clipboard-item, note-item and bookmarks/row (fixed-height outer, card class,
      absolute footer clearing the 108px action column, the two 50px action
      columns). The rows keep their own content/actions as children/slots.
- [x] `UrlParts`: the `Each of={parts()}` → Text / ContextMenu(open-in-browser +
      QR) renderer is written four times (clipboard-item, note-item,
      clipboard-item-dialog, note-item-dialog). One component, props: parts.
- [x] `ExpandedView`: the three fullscreen expanded dialogs
      (clipboard-item-dialog 142, note-item-dialog 124, bookmarks/dialog 113) are
      one shell: header (title, meta row with TagSwatches, close Fab) + body.
      Props: title, meta (ReactNode), onClose, children.
- [x] `ColorSwatchPicker`: the dot picker is written three times (tag-item-dialog,
      tags/page, tagged-items/page — the last with an outline instead of a
      boxShadow ring). One component: values, selected, onPick.
- [x] `SearchField`: nav-bar's 300px field and page-header's 600px field are the
      same shape (rounded box, transparent Input, clear button, focus-on-open
      effect). One component with a width prop.

### S3 — pages and state lose their twins
- [x] `src/utils/search.ts`: the three `matchesSearch` copies (widget clipboard
      page, manager clipboard page, tagged-items page's clipboard case) become one
      `matchesClipperEntry` + per-kind predicates.
- [x] The three manager list pages (clipboard, bookmarks, notes) share the same
      boilerplate (showSearch/searchQuery signals, toggleSearch, filtered
      computed, page shell styles, PageHeader, List + empty state). A
      `useSearchableList` hook (or a small `SearchablePage` wrapper) drops each
      page to its data + predicate.
- [x] `WindowDialogs` base class: `tagDialog`/`confirm` signals are written twice
      (WidgetState, ManagerState). A base class holds them; `windowStateOf`
      returns the base type where only those two are read.
- [x] Both shells mount the same five overlays (Toasts, ActionConfirmation,
      TagItemDialog, ClipboardItemDialog, NoteItemDialog) → one `WindowOverlays`
      component; the shells add their window-specific dialogs.
- [x] settings/page.tsx (650 lines, the largest file): split into the five cards
      it already draws (theme, lighting, filters, advanced, danger zone) under
      `pages/widget/settings/`; the two history Selects become one data-driven
      row (the lighting selector's option array is the pattern); the filter
      block's inline "Are you sure?" reuses the file's own `InlineConfirm`;
      `patchSettings(partial)` replaces the two copy-pasted
      `app.shared.settings = {...}; actions.updateSettings({...})` pairs.
- [x] `src/utils/text.ts`: `processBytes` = decode + `processText` (the two
      bodies are identical); replace the stateful `/g` `urlRegex.test()` with a
      fresh-regex test per part (the current code works only by the text/url
      alternation of `split` — a latent trap).

### S4 — small consistencies
- [ ] events.ts: the three startup-error-dedupe module lets
      (`receivedDuringStartup`/`readingStartup`/`startupErrorKey`) become one
      small structure with a clear lifecycle.
- [ ] `bookmarkImageSrc` moves out of bookmarks/row.tsx into `src/utils/images.ts`
      (it is a util, exported across folders).
- [ ] Rust (flagged, optional): the ~15 `log::info!("Reading …")` lines across
      filters/notes/tags/bookmarks/settings are noise; mutations keep their log.
      Decide before touching.

### S5 — docs
- [ ] DEVELOPMENT.md: record the shared-primitives map (classes.ts, RowCard,
      UrlParts, ExpandedView, ColorSwatchPicker, SearchField) so the next pass
      extends them instead of re-forking them.

### Explicitly not in scope
- Wire-format field names crossing JS↔Rust JSON stay (snake_case where they are).
- The `windowStateOf` routing, the `<If when>` gating and the per-window dialog
  isolation stay — they are the reactivity contract, not duplication.
- themes.ts's two gradient tables (`colors` vs `clipperBg`) genuinely disagree on
  yellow; unifying them is a visual change, not a simplification — leave unless
  the user wants it.
- The parked files-page drag flicker/drop question and the position-across-hide
  platform finding stay parked/documented.
