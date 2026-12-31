// The clipboard history
// list. The search query filters the text entries; the list virtualizes at
// 120px rows.
import { computed } from "nsh";
import type { ClipboardEventJson } from "clipper-native";
import { List } from "nsh";
import { app } from "../../../state";
import { matchesClipperEntry } from "../../../utils/search";
import { ClipboardItem } from "../../../components/clipboard-item";
import { Text, View } from "nsh";

const ITEM_HEIGHT = 120; // the virtualized row height

export function ClipboardPage() {
  // The nav bar's single search signal, filtered here.
  const filtered = computed(() => {
    const query = app.widget.search;
    return query
      ? app.shared.entries.filter((entry: ClipboardEventJson) =>
          matchesClipperEntry(entry, query),
        )
      : app.shared.entries;
  });

  return (
    <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <List
        style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        each={filtered()}
        keyExtractor={(entry: ClipboardEventJson) => entry.id}
        estimatedItemSize={ITEM_HEIGHT}
        empty={
          <View class="m-1">
            <Text>Your clipboard entries will appear here! 📖</Text>
          </View>
        }
      >
        {(entry) => <ClipboardItem entry={entry} />}
      </List>
    </View>
  );
}
