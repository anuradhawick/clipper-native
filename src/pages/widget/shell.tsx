// The app shell — the clipper-bg gradient
// panel (the theme's `${color}-${lighting}` gradient), the nav bar, the
// routed page, and the app-wide overlays (the drag-drop hint, the toasts,
// the dialogs).
//
// The shell is the widget window's root: it resolves the window's view state
// (`app.widget`) once and hands it to the nav bar, the routed page and the
// overlays as the `win` prop, so everything below reads and writes this
// window's own state explicitly.
//
// The window is fixed at 800×400 (resizable false, min = max = 800×400),
// so the panel keeps its fixed size too.
import { View } from "nsh";
import { app, actions } from "../../state";
import { clipperBgStyle } from "../../utils/themes";
import { NavBar } from "./components/nav-bar";
import { ClipboardPage } from "./clipboard/page";
import { NotesPage } from "./notes/page";
import { FilesPage } from "./files/page";
import { SettingsPage } from "./settings/page";
import { DragDropOverlay } from "../../components/drag-drop-overlay";
import { WindowOverlays } from "../../components/window-overlays";

const MAIN_WINDOW_WIDTH = 800;
const MAIN_WINDOW_HEIGHT = 400;

export function Widget() {
  const win = app.widget;

  return (
    <View
      class="text-foreground"
      style={{
        width: MAIN_WINDOW_WIDTH,
        height: MAIN_WINDOW_HEIGHT,
        flexDirection: "column",
        overflow: "hidden",
        borderRadius: 12, // rounded-xl
        ...clipperBgStyle(),
      }}
      // The OS file drag props:
      // the overlay shows while files are dragged over, the drop copies them.
      onFileDragEnter={() => (win.dragOverlay = true)}
      onFileDragLeave={() => (win.dragOverlay = false)}
      onFileDrop={(event) => {
        win.dragOverlay = false;
        void actions.handleFileDrop(event.uris);
      }}
    >
      {/* the nav bar */}
      <NavBar win={win} />

      {/* the routed page */}
      <View
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          borderRadius: 8, // rounded-lg
          overflow: "hidden",
          boxShadow: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)", // shadow-inner
        }}
      >
        <If when={win.page === "clipboard"}>
          <ClipboardPage win={win} />
        </If>
        <If when={win.page === "notes" || win.page === "notes-new"}>
          <NotesPage win={win} />
        </If>
        <If when={win.page === "files"}>
          <FilesPage win={win} />
        </If>
        <If when={win.page === "settings"}>
          <SettingsPage win={win} />
        </If>
      </View>

      {/* the app-wide overlays: the drag hint, then the window's overlay set
          (the toasts, the dialogs and the expanded-item views — all fixed
          over the window) */}
      <DragDropOverlay win={win} />
      <WindowOverlays win={win} />
    </View>
  );
}
