// The clipboard history list.
// The search query filters the text entries; the list virtualizes at
// 120px rows.
import { computed } from "nsh";
import { List } from "nsh";
import {app, type ClipperEntry} from "../../../state";
import { asPlainText } from "../../../utils/text";
import { ClipboardItem } from "../../../components/clipboard-item";
import { Text, View } from "nsh";

const ITEM_HEIGHT = 120; // the virtualized row height

export function ClipboardPage() {
  // The nav bar's single search signal, filtered here.
  const filtered = computed(() => {
    const query = app.widget.search;
    if (!query) {
      return app.shared.entries;
    }
    return app.shared.entries.filter((entry: ClipperEntry) =>
      matchesSearch(entry, query),
    );
  });

  return (
    <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <List
        style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        each={filtered()}
        keyExtractor={(entry: ClipperEntry) => entry.id}
        estimatedItemSize={ITEM_HEIGHT}
        empty={
          <View class="px-2 py-1">
            <Text>
              Your clipboard entries will appear here! 📖
            </Text>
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