// The app shell — the clipper-bg gradient
// panel (the theme's `${color}-${lighting}` gradient), the nav bar, the
// routed page, and the app-wide overlays (the drag-drop hint, the toasts,
// the dialogs).
//
// The window is fixed at 800×400 (resizable false, min = max = 800×400),
// so the panel keeps its fixed size too.
import { View } from "nsh";
import { app, actions } from "../../state";
import { clipperBgStyle } from "../../utils/themes";
import { NavBar } from "./components/nav-bar";
import { DragDropOverlay } from "./components/drag-drop-overlay";
import { ClipboardPage } from "./clipboard/page";
import { NotesPage } from "./notes/page";
import { FilesPage } from "./files/page";
import { SettingsPage } from "./settings/page";
import { ClipboardItemDialog } from "../../components/clipboard-item-dialog";
import { NoteItemDialog } from "../../components/note-item-dialog";
import { Toasts } from "../../components/toasts";
import { ActionConfirmation } from "../../components/action-confirmation";
import { TagItemDialog } from "../../components/tag-item-dialog";

const MAIN_WINDOW_WIDTH = 800;
const MAIN_WINDOW_HEIGHT = 400;

export function Widget() {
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
      onFileDragEnter={() => (app.widget.dragOverlay = true)}
      onFileDragLeave={() => (app.widget.dragOverlay = false)}
      onFileDrop={(event) => {
        app.widget.dragOverlay = false;
        void actions.handleFileDrop(event.uris);
      }}
    >
      {/* the nav bar */}
      <NavBar />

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
        <If when={app.widget.page === "clipboard"}>
          <ClipboardPage />
        </If>
        <If
          when={app.widget.page === "notes" || app.widget.page === "notes-new"}
        >
          <NotesPage />
        </If>
        <If when={app.widget.page === "files"}>
          <FilesPage />
        </If>
        <If when={app.widget.page === "settings"}>
          <SettingsPage />
        </If>
      </View>

      {/* the app-wide overlays: the drag hint, the error toasts, the dialogs
          and the expanded-item views (all fixed over the window) */}
      <DragDropOverlay />
      <Toasts />
      <ActionConfirmation />
      <TagItemDialog />
      <ClipboardItemDialog />
      <NoteItemDialog />
    </View>
  );
}
