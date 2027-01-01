// The bookmark list with its
// search and the clear-all action. The rows are the manager's BookmarkItem
// (the widget window has no bookmarks page), which write this window's own
// view state (`win`).
import type { BookmarkItem } from "clipper-native";
import { List, Text, View } from "nsh";
import { app, actions } from "../../../state";
import type { WindowView } from "../../../state";
import { matchesBookmark } from "../../../utils/search";
import { BookmarkItem as BookmarkItemRow } from "./row";
import { FabButton } from "../../../components/fab";
import { BroomSparkles } from "nsh-icon-lucide";
import { PageHeader } from "../components/page-header";
import { useSearchableList } from "../components/use-searchable-list";

const ITEM_HEIGHT = 140; // the virtualized row height

export interface BookmarksPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function BookmarksPage(props: BookmarksPageProps) {
  const win = props.win;
  const list = useSearchableList(() => app.shared.bookmarks, matchesBookmark);

  const clearBookmarks = (): void => {
    win.confirm = {
      title: "Clear Bookmarks",
      message: "Are you sure you want to clear all bookmarks?",
      onConfirm: () => actions.clearBookmarks(),
    };
  };

  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <PageHeader
        title="Bookmarks"
        placeholder="Search bookmarks"
        showSearch={list.showSearch}
        searchQuery={list.searchQuery}
        onSearchQuery={(value) => list.searchQuery.set(value)}
        onToggleSearch={list.toggleSearch}
        actions={
          <FabButton
            icon={BroomSparkles}
            tooltip="Clear all bookmarks"
            onPress={clearBookmarks}
          />
        }
      />

      <List
        style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        each={list.filtered()}
        keyExtractor={(entry: BookmarkItem) => entry.id}
        estimatedItemSize={ITEM_HEIGHT}
        empty={
          <View class="m-1">
            <Text>Your bookmark entries will appear here! 📖</Text>
          </View>
        }
      >
        {(entry) => <BookmarkItemRow win={win} entry={entry} />}
      </List>
    </View>
  );
}
