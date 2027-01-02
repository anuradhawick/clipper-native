// The manager window's shell — the
// clipper-bg gradient, the nav pane (2/10) and the routed page (8/10).
//
// The shell is the manager window's root: it resolves the window's view state
// (`app.manager`) once and hands it to the nav pane, the routed page and the
// overlays as the `win` prop, so everything below reads and writes this
// window's own state explicitly. (The state is engine-wide, so the manager
// window and the widget window share the data groups; each window routes its
// own pages and mounts its own overlay set.)
import { View } from "nsh";
import { app, actions } from "../../state";
import { clipperBgStyle } from "../../utils/themes";
import { NavPane } from "./components/nav-pane";
import { ClipboardPage } from "./clipboard/page";
import { NotesPage } from "./notes/page";
import { FilesPage } from "./files/page";
import { BookmarksPage } from "./bookmarks/page";
import { TaggedItemsPage } from "./tagged-items/page";
import { TagsPage } from "./tags/page";
import { TagEditDialog } from "./tags/dialog";
import { BookmarkItemDialog } from "./bookmarks/dialog";
import { DragDropOverlay } from "../../components/drag-drop-overlay";
import { WindowOverlays } from "../../components/window-overlays";

export function ManagerShell() {
  const win = app.manager;

  return (
    <View
      class="text-foreground"
      style={{
        width: "100%",
        height: "100%",
        flexDirection: "row",
        overflow: "hidden",
        ...clipperBgStyle(),
      }}
      // The OS file drag props: the overlay shows while files are dragged
      // over, the drop copies them into managed storage.
      onFileDragEnter={() => (win.dragOverlay = true)}
      onFileDragLeave={() => (win.dragOverlay = false)}
      onFileDrop={(event) => {
        win.dragOverlay = false;
        void actions.handleFileDrop(event.uris);
      }}
    >
      {/* the nav pane: 2/10 of the window */}
      <NavPane win={win} />

      {/* the routed page: 8/10 */}
      <View
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <View
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            borderRadius: 8, // rounded-lg
            overflow: "hidden",
            boxShadow: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)", // shadow-inner
            paddingTop: 4, // pt-1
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
          <If when={win.page === "bookmarks"}>
            <BookmarksPage win={win} />
          </If>
          <If when={win.page === "tagged-items"}>
            <TaggedItemsPage win={win} />
          </If>
          <If when={win.page === "tags"}>
            <TagsPage win={win} />
          </If>
        </View>
      </View>

      {/* the app-wide overlays: the drag hint, then the window's overlay set
          (the toasts, the dialogs and the expanded-item views — each renders
          only in the window whose row asked for it), then the manager's own
          (the tag-edit and bookmark dialogs) */}
      <DragDropOverlay win={win} />
      <WindowOverlays win={win} />
      <TagEditDialog win={win} />
      <BookmarkItemDialog win={win} />
    </View>
  );
}
