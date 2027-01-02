# Development notes

How the app is put together, and the engine quirks it works around. For what the
app is and how to install it, see [README.md](README.md).

A TSX app extended with Rust. `App.tsx` is the app (split it into modules under
`src/` as it grows), and its Rust lives in `ext/`: `ext/clipper-native` is an
[nshm](https://nsh.dev/docs/nshm) of the app's own, listed in `nsh.json`
`"dependencies"` by path, whose `#[native_module("clipper-native")]` exports a
component (`Badge`), a module (`Format`) and a class (`Counter`) that `App.tsx`
imports from `clipper-native`.

```text
App.tsx              the entry
src/
├── pages/           the windows: <window>/{page,row,dialog,icon}.tsx + components/
├── components/      the shared pieces (rows, dialogs, FABs, toasts)
├── state/           the app state: the state classes (app.widget /
│                    app.manager / app.shared), actions/, init, events
└── utils/           themes, formatting, text splitting
ext/                 the app's Rust: one nshm crate per directory
└── clipper-native/
    ├── Cargo.toml
    └── src/         lib.rs + the split domains (clipboard/, bookmarks/, tags/)
                     + the single-file ones (db, settings, filters, notes, files, …)
nsh.json             "dependencies": { "clipper-native": { "path": "ext/clipper-native" } }
```

Add another crate with `cargo new --lib ext/<name>` and `nsh add --path ext/<name>`.

```sh
nsh run                      # this machine's backend; --target ios, android, web, macos, linux, windows or gpui
nsh check                    # type checks App.tsx against the declarations generated from it
nsh test                     # App.test.tsx, headless (cargo test in ext/<crate> for the Rust); --target to run it on a platform
nsh package --target web     # or ios, android, macos, linux, windows
```

`nsh` describes the crate's exports with a small program of the crate and builds
the app's hosts with it linked in. TSX edits are hot updates; Rust edits rebuild
and restart the app. The first build writes the crate's TypeScript declarations
into `.nsh/types/clipper-native.d.ts`, doc comments included.

A function or a member runs the way its Rust signature says: one that is not
`async` runs inside the TSX call and returns its value (`Format.times(2)`,
`counter.count`); an `async fn` returns a Promise and runs as a task with NSH's
services; a module function taking `cx: &mut ModuleCx` reaches the platform in
order with the UI and returns a Promise. Register more in
`ext/clipper-native/src/lib.rs` with `registry.register::<…>()` (components),
`registry.module::<…>()` and `registry.class::<…>()`.

The `nsh` commands build the app's hosts with the nshm linked in, from the NSH
crates its `Cargo.toml` depends on: crates.io's at the version of the `nsh` you
run (keep the `nsh-*` dependencies at that version when you upgrade `nsh`), or
an NSH checkout's by path.

## A title bar of your own

The window keeps the system's title bar. To draw your own in its place (the
window's background up to its top edge, your controls beside the window's), hide
the system's and lay out a `TitleBar` row at the top: it moves the window and
keeps its content clear of the window controls where it meets them, so a bar over
each pane of a split view only steps aside on the pane at the window's edge.

```tsx
import { mount, Text, View } from "nsh";
import { TitleBar } from "nsh/base";
import { Window } from "nsh/desktop";

mount(() => (
  <Window id="main" titleBar={{ style: "hidden" }}>
    <View class="flex-1">
      <TitleBar class="h-11 border-b border-border">
        <Text class="px-3 font-semibold">clipper</Text>
      </TitleBar>
    </View>
  </Window>
));
```

Its own padding goes on a view inside it; see
[TitleBar](https://nsh.dev/elements/title-bar).

NSH-generated files stay in `.nsh/`: runner sources in `.nsh/rust/` and default
packages in `.nsh/out/`. Cargo keeps its normal `target/` directory and respects
your existing `CARGO_TARGET_DIR`.

We recommend building with [huacnlee/cargo](https://github.com/huacnlee/cargo),
the Cargo NSH is developed with: a drop-in fork that builds each dependency once
for all your projects and Git worktrees and keeps its build directory under a
size limit on its own, with nothing to configure. It builds under
`~/.cargo/targets/` and still puts the binaries in `target/`; it replaces
`~/.cargo/bin/cargo`, and its README says how to put rustup's back.

```sh
curl -fsSL https://huacnlee.github.io/cargo/install.sh | sh     # Windows: irm https://huacnlee.github.io/cargo/install.ps1 | iex
```

## Port notes and deviations (Tauri/Angular → NSH)

- **Window position:** the nav bar wears the engine's window-drag handle
  (`desktop={{ windowDrag: true }}`) and pressing it moves the widget — with a
  real pointer. An app-side `WindowRef.setBounds` is not a move path on Wayland
  (a probe: the press fires, the mapped window does not move), and synthetic
  drags that never hold a button never begin a move-drag either, so automated
  input alone will not move the window. `level`/`workspaces` remain silently
  ignored by the backend. The widget opens with `defaultPosition: "center"`:
  macOS and X11 honor it; on Wayland the compositor's placement wins (usually
  centered), as it does for every client there.
- **Hide/show and position (Wayland):** the engine's `hide()` unmaps the
  window and `show()` re-maps it at the desktop's placement, so a moved
  position does not survive hide/show — the compositor owns the frame, and
  the app cannot capture the moved position to re-apply it: `state().bounds`
  reports (0,0) on this backend and `onBoundsChange` never fires (probes),
  and `setBounds`/`setPlacement` do not move a mapped window. Minimizing
  keeps the frame but this backend cannot un-minimize it app-side (verified:
  minimized stays minimized through `show()`, `restore()` and `focus()`), so
  hiding stays `hide()`. The moved position therefore follows the desktop
  across hide/show; moving the widget is the nav-bar drag's job.

- **Runtime contract:** a sync native module fn runs with no reactive runtime
  entered, so owner-scoped APIs (`spawn`, `set_interval`, the ambient
  `data_dir`/`open_path`/`set_clipboard_text`/`fetch`) panic or no-op inside
  them. The clipboard watcher's 500 ms poll is therefore driven from the TSX
  side (`src/state/`'s `setInterval` → `Clipboard.pollOnce`, a graph-free sync
  fn); the DB path uses the app_dirs `nsh_core::data_dir`; note copies go
  through arboard; image entries' temp path is opened by the TSX side
  (`openPath` of `nsh/desktop`); bookmark fetching lives in an async module
  fn (`Bookmarks.extract`) whose body runs as a task.
- **Live updates ride the engine's bindings, not body reads:** a signal write
  made inside an event handler re-runs component bodies, but that scheduling
  proved partial in practice — views mounted at startup kept stale inline styles
  (the nav bar's left FABs stayed on the startup theme while later-
  mounted ones followed), and a write from an `Events.on` listener callback
  (Rust → JS delivery) stores the value and schedules nothing. The mechanisms
  that update reliably are the ones the engine compiles into bindings —
  `If when`, `Text` children, `Each of` — plus the theme layer's token classes
  (`bg-primary` and friends), which `setTheme` restyles live on every switch.
  An inline style does not follow a switch: it is written when the view is
  created and never restyled after, whether its value is a literal, a `var()`
  reference (the theme layer resolves `var()` eagerly and exposes no CSS custom
  properties) or a `token()` read from a component body. Hence: theme-following
  surfaces wear token classes, never inline styles. Hence: FAB surfaces are
  token classes; the tag dialog's visibility is an
  `<If when={windowStateOf(win.id).tagDialog !== null}>` binding (as a body-read `open` prop it
  never flipped, so the dialog never opened); the settings page still patches
  its mirror synchronously in its handlers so the listener's silent write keeps
  the mirror consistent.
- **Popup-layer quirks (nsh, not the app):** the row menu's popup anchors at its
  trigger and clips at the window's right edge on the right-most rows (the old
  app's mat-menu repositioned inside the viewport); the tag dialog's "Create tag"
  input is not a Tab stop — a real mouse click focuses it (the keyboard Tab
  chain walks the window behind the dialog). Dialog open/close and the row tag
  swatches are live via the `If` binding / `Each` bindings.
- **Icons are drawn, never typed:** the icon font is gone. Typed ligature
  icons (the icon's name typed in the `material-icons` font, leaning on the
  text shaper's ligature substitution) work on Linux/HarfBuzz, but macOS's
  text stack renders that font family's glyphs **blank** (the substitution
  never applies at the app level; a raw CoreText test proves the font itself
  is fine, the engine path is not), which also left blank-but-measured runs
  overflowing buttons and stealing hit-testing. So icons are drawn vectors
  instead: `nsh-icon`'s `<Icon>` renders the SVGs from `nsh-icon-lucide`
  through the image pipeline, identically on every platform. Each call site
  imports the Lucide constant it draws and hands it to `<Icon>` — no name
  strings, no lookup table, so a wrong or missing icon is a compile error
  rather than a runtime question mark. Where the Material name had no Lucide
  twin the call site says so in a comment: `Trash` over the deprecated
  `Trash2`, `Broom` for clear-all, `Folder` for the Files nav button (not a
  copy glyph), `File` and `FolderArchive` for the absent `FileOpen` and
  `FolderZip`.
- **Stubs (logged only):** none left of the Tauri plugins — see below. The
  manager window and QR viewer are real now (nsh `Window.open`). System-theme
  watching works too: the `system` lighting goes to the framework as-is and
  follows the OS appearance (`setColorScheme("system")`, the reactive
  `colorScheme` accessor) — the nsh counterpart of the old app's
  `matchMedia("(prefers-color-scheme: dark)")` watch.
- **Autolaunch + global shortcut (real):** the Tauri app's autostart and
  global-shortcut plugins are wired through nsh's
  `Application.setLaunchAtLogin` / `launchAtLogin` and
  `GlobalShortcut.register`. The autolaunch state lives in the system; the
  settings row carries a placeholder and the TSX mirror is the patched value
  (read at startup, patched on toggle). Key spellings differ between the two
  stacks — the old app stored tao's `"Ctrl+Alt+KeyC"`, nsh's `register` wants
  its menu-item spelling (`"ctrl+alt+c"`) — so the settings are normalized (tao
  key names → nsh menu spelling) where they enter state; a migrated row
  registers as-is. On Linux the global shortcut goes through the XDG portal
  (`org.freedesktop.portal.GlobalShortcuts`): the desktop may ask the user to
  confirm it or let them pick another keystroke, and Hyprland binds it in its own
  configuration.
- **Tray (real):** nsh's `Tray.set` — a StatusNotifierItem on Linux (Plasma,
  Waybar and most panels; GNOME needs the AppIndicator extension, so the icon
  may not show there without it). The menu is the old one: Show/Hide, Manager,
  About, Quit.
- **Look deviations:** the FABs wear the theme's `primary` token class (the
  Material mini-fab wore the primary palette too); toasts without the progress
  bar; expanded views close via the button only (no backdrop/Escape); the files
  page scrolls instead of clipping; `ShortcutInput` stores nsh keymap spellings;
  `Menu.popup` items are label-only (MenuItem icons are ImageAsset-only).
- **nsh `TextStyle` has no `whiteSpace`/`wordBreak`** (only `overflow:
  "visible" | "hidden"`), so multi-line truncation uses `numberOfLines` +
  `textOverflow: "ellipsis"` instead of the web app's CSS wrapping; the
  `break-all` utility class is unknown to nsh and was dropped.
- **Test-harness note (not an app bug):** synthetic pen clicks from
  computer-use do not reach nsh popup/overlay layers (Dialog buttons,
  `Menu.popup`) on Wayland — real input works; keyboard (Escape, typing) does.
  This is a synthetic-input limitation of the test tool, not a defect.
- **Improvements over the Angular original:** the files page grid scrolls; the
  tag badge is legible in dark mode; the QR viewer's URL is reactive (the old
  app showed a stale URL until reopened).

## Shared components contract (Phase 10)

The old Angular app duplicated the clipboard/note row components between
`pages/widget/` and `pages/manager/` (byte-identical templates). The nsh app
keeps one copy of each: `src/components/` is the shared folder; window-specific
wrappers (pages, dialogs tied to one window) stay in `src/pages/<window>/`.

- Components inside a `List` take props as **thunks** (`entry: () => ClipperEntry`);
  every dynamic read goes through the thunk inside a binding, because List cells
  are recycled across entries.
- Dialogs are controlled (`open`/`close` props or a signal in `ui`); they never
  own their visibility state.