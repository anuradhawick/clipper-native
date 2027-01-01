// The clipboard history
// list. The nav bar's search query filters the text entries; the list
// virtualizes at 120px rows. The rows are the shared ClipboardItem, which
// write this window's own view state (`win`).
import { computed } from "nsh";
import type { ClipboardEvent } from "clipper-native";
import { List } from "nsh";
import { app } from "../../../state";
import type { WindowView } from "../../../state";
import { matchesClipperEntry } from "../../../utils/search";
import { ClipboardItem } from "../../../components/clipboard-item";
import { Text, View } from "nsh";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface ClipboardPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function ClipboardPage(props: ClipboardPageProps) {
  const win = props.win;

  // The nav bar's single search signal, filtered here.
  const filtered = computed(() => {
    const query = win.search;
    return query
      ? app.shared.entries.filter((entry: ClipboardEvent) =>
          matchesClipperEntry(entry, query),
        )
      : app.shared.entries;
  });

  return (
    <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <List
        style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        each={filtered()}
        keyExtractor={(entry: ClipboardEvent) => entry.id}
        estimatedItemSize={ITEM_HEIGHT}
        empty={
          <View class="m-1">
            <Text>Your clipboard entries will appear here! 📖</Text>
          </View>
        }
      >
        {(entry) => <ClipboardItem win={win} entry={entry} />}
      </List>
    </View>
  );
}
