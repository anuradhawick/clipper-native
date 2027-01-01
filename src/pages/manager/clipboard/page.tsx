// The clipboard history
// list with its search and the clear-all action. The rows are the shared
// ClipboardItem, which write this window's own view state (`win`).
import type { ClipboardEvent } from "clipper-native";
import { List, Text, View } from "nsh";
import { app, actions } from "../../../state";
import type { WindowView } from "../../../state";
import { matchesClipperEntry } from "../../../utils/search";
import { ClipboardItem } from "../../../components/clipboard-item";
import { FabButton } from "../../../components/fab";
import { BroomSparkles } from "nsh-icon-lucide";
import { PageHeader } from "../components/page-header";
import { useSearchableList } from "../components/use-searchable-list";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface ClipboardPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function ClipboardPage(props: ClipboardPageProps) {
  const win = props.win;
  const list = useSearchableList(() => app.shared.entries, matchesClipperEntry);

  const clearClipboardHistory = (): void => {
    win.confirm = {
      title: "Clear Clipboard History",
      message: "Are you sure you want to clear all clipboard entries?",
      onConfirm: () => actions.clear(),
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
        title="Clipboard"
        placeholder="Search clipboard"
        showSearch={list.showSearch}
        searchQuery={list.searchQuery}
        onSearchQuery={(value) => list.searchQuery.set(value)}
        onToggleSearch={list.toggleSearch}
        actions={
          <FabButton
            icon={BroomSparkles}
            tooltip="Clear all clipboard entries"
            onPress={clearClipboardHistory}
          />
        }
      />

      <List
        style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        each={list.filtered()}
        keyExtractor={(entry: ClipboardEvent) => entry.id}
        estimatedItemSize={ITEM_HEIGHT}
        empty={
          <View class="px-2 py-1">
            <Text>Your clipboard entries will appear here! 📖</Text>
          </View>
        }
      >
        {(entry) => <ClipboardItem win={win} entry={entry} />}
      </List>
    </View>
  );
}
