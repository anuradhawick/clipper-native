// The bookmark list with its
// search and the clear-all action. The rows are the manager's BookmarkItem
// (the widget window has no bookmarks page).
import { computed, signal } from "nsh";
import { currentWindow } from "nsh/desktop";
import { List, Text, View } from "nsh";
import { app, actions, type BookmarkEntry } from "../../../state";
import { BookmarkItem } from "./row";
import { FabButton } from "../../../components/fab";
import { PageHeader } from "../components/page-header";

const ITEM_HEIGHT = 140; // the virtualized row height

export function BookmarksPage() {
  const win = currentWindow();
  const showSearch = signal(false);
  const searchQuery = signal("");

  const toggleSearch = (): void => {
    const shouldShow = !showSearch();
    showSearch.set(shouldShow);
    if (!shouldShow) {
      searchQuery.set("");
    }
  };

  // The page's computed over the bookmarks.
  const filtered = computed(() => {
    const query = searchQuery();
    if (!query) {
      return app.shared.bookmarks;
    }
    return app.shared.bookmarks.filter((entry: BookmarkEntry) =>
      matchesSearch(entry, query),
    );
  });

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
        showSearch={showSearch}
        searchQuery={searchQuery}
        onSearchQuery={(value) => searchQuery.set(value)}
        onToggleSearch={toggleSearch}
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
        each={filtered()}
        keyExtractor={(entry: BookmarkEntry) => entry.id}
        estimatedItemSize={ITEM_HEIGHT}
        empty={
          <View class="m-1">
            <Text>Your bookmark entries will appear here! 📖</Text>
          </View>
        }
      >
        {(entry) => <BookmarkItem entry={entry} />}
      </List>
    </View>
  );
}

// The search predicate.
function matchesSearch(entry: BookmarkEntry, query: string): boolean {
  if (!query) {
    return true;
  }
  const normalizedQuery = query.toLowerCase();
  return (
    entry.url.toLowerCase().includes(normalizedQuery) ||
    entry.text.toLowerCase().includes(normalizedQuery)
  );
}
