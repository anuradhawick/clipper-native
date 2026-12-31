// The manager window's shell — the
// clipper-bg gradient, the nav pane (2/10) and the routed page (8/10).
//
// The pages switch on the shared `app.manager.managerPage` signal (the state is
// engine-wide, so the manager window and the widget window read the same
// groups; each window routes its own pages and mounts its own overlay set).
import { View } from "nsh";
import { app } from "../../state";
import { clipperBgStyle } from "../../utils/themes";
import { NavPane } from "./components/nav-pane";
import { ClipboardPage } from "./clipboard/page";
import { NotesPage } from "./notes/page";
import { BookmarksPage } from "./bookmarks/page";
import { TaggedItemsPage } from "./tagged-items/page";
import { TagsPage } from "./tags/page";
import { TagEditDialog } from "./tags/dialog";
import { BookmarkItemDialog } from "./bookmarks/dialog";
import { WindowOverlays } from "../../components/window-overlays";

export function ManagerShell() {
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
    >
      {/* the nav pane: 2/10 of the window */}
      <NavPane />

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
          <If when={app.manager.managerPage === "clipboard"}>
            <ClipboardPage />
          </If>
          <If
            when={
              app.manager.managerPage === "notes" ||
              app.manager.managerPage === "notes-new"
            }
          >
            <NotesPage />
          </If>
          <If when={app.manager.managerPage === "bookmarks"}>
            <BookmarksPage />
          </If>
          <If when={app.manager.managerPage === "tagged-items"}>
            <TaggedItemsPage />
          </If>
          <If when={app.manager.managerPage === "tags"}>
            <TagsPage />
          </If>
        </View>
      </View>

      {/* the app-wide overlays: the window's overlay set (the toasts, the
          dialogs and the expanded-item views — each renders only in the
          window whose row asked for it), then the manager's own (the
          tag-edit and bookmark dialogs) */}
      <WindowOverlays />
      <TagEditDialog />
      <BookmarkItemDialog />
    </View>
  );
}
