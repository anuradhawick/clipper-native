// The clipboard history
// list with its search and the clear-all action. The rows are the shared
// ClipboardItem.
import { computed, signal } from "nsh";
import { currentWindow } from "nsh/desktop";
import { List, Text, View } from "nsh";
import { app, actions, type ClipperEntry } from "../../../state";
import { asPlainText } from "../../../utils/text";
import { ClipboardItem } from "../../../components/clipboard-item";
import { FabButton } from "../../../components/fab";
import { PageHeader } from "../components/page-header";

const ITEM_HEIGHT = 120; // the virtualized row height

export function ClipboardPage() {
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

  // The page's computed over the history.
  const filtered = computed(() => {
    const query = searchQuery();
    if (!query) {
      return app.shared.entries;
    }
    return app.shared.entries.filter((entry: ClipperEntry) =>
      matchesSearch(entry, query),
    );
  });

  const clearClipboardHistory = (): void => {
    actions.confirm(win.id, {
      title: "Clear Clipboard History",
      message: "Are you sure you want to clear all clipboard entries?",
      onConfirm: () => actions.clear(),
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
        title="Clipboard"
        placeholder="Search clipboard"
        showSearch={showSearch}
        searchQuery={searchQuery}
        onSearchQuery={(value) => searchQuery.set(value)}
        onToggleSearch={toggleSearch}
        actions={
          <FabButton
            icon="delete_sweep"
            tooltip="Clear all clipboard entries"
            onPress={clearClipboardHistory}
          />
        }
      />

      <List
        style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        each={filtered()}
        keyExtractor={(entry: ClipperEntry) => entry.id}
        estimatedItemSize={ITEM_HEIGHT}
        empty={
          <View class="px-2 py-1">
            <Text>Your clipboard entries will appear here! 📖</Text>
          </View>
        }
      >
        {(entry) => <ClipboardItem entry={entry} />}
      </List>
    </View>
  );
}

// The search predicate.
function matchesSearch(entry: ClipperEntry, query: string): boolean {
  if (!query) {
    return true;
  }
  if (entry.kind !== "Text") {
    return false;
  }
  return asPlainText(entry.entry as number[])
    .toLowerCase()
    .includes(query.toLowerCase());
}
