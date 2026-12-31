// The bookmark list with its
// search and the clear-all action. The rows are the manager's BookmarkItem
// (the widget window has no bookmarks page).
import { currentWindow } from "nsh/desktop";
import type { BookmarkItem } from "clipper-native";
import { List, Text, View } from "nsh";
import { app, actions } from "../../../state";
import { matchesBookmark } from "../../../utils/search";
import { BookmarkItem as BookmarkItemRow } from "./row";
import { FabButton } from "../../../components/fab";
import { PageHeader } from "../components/page-header";
import { useSearchableList } from "../components/use-searchable-list";

const ITEM_HEIGHT = 140; // the virtualized row height

export function BookmarksPage() {
  const win = currentWindow();
  const list = useSearchableList(() => app.shared.bookmarks, matchesBookmark);

  const clearBookmarks = (): void => {
    actions.confirm(win.id, {
      title: "Clear Bookmarks",
      message: "Are you sure you want to clear all bookmarks?",
      onConfirm: () => actions.clearBookmarks(),
    });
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
            icon="delete_sweep"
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
        {(entry) => <BookmarkItemRow entry={entry} />}
      </List>
    </View>
  );
}
