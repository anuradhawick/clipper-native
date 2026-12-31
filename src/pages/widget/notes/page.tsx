// The notes list (or the new-note
// editor while the route is notes-new). The search query filters the notes;
// the list virtualizes at 120px rows.
import { computed } from "nsh";
import type { NoteItem } from "clipper-native";
import { List, Text, View, Scroll } from "nsh";
import { app } from "../../../state";
import { matchesNote } from "../../../utils/search";
import { NoteItem as NoteItemRow } from "../../../components/note-item";
import { NewNote } from "../../../components/new-note";

const ITEM_HEIGHT = 120; // the virtualized row height

export function NotesPage() {
  // The nav bar's single search signal, filtered here.
  const filtered = computed(() => {
    const query = app.widget.search;
    return query
      ? app.shared.notes.filter((note: NoteItem) => matchesNote(note, query))
      : app.shared.notes;
  });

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
      {/* the new-note editor replaces the list while the route is notes-new */}
      <If when={app.widget.page === "notes-new"}>
        <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
          <NewNote
            active={() => app.widget.page === "notes-new"}
            onSaved={() => (app.widget.page = "notes")}
            subtitle="Write a note and keep it in your notes list."
          />
        </Scroll>
      </If>
      <If when={app.widget.page !== "notes-new"}>
        <List
          style={{ flex: 1, minWidth: 0, minHeight: 0 }}
          each={filtered()}
          keyExtractor={(note: NoteItem) => note.id}
          estimatedItemSize={ITEM_HEIGHT}
          empty={
            <View class="m-1">
              <Text>Your notes will appear here! 📖</Text>
            </View>
          }
        >
          {(note) => <NoteItemRow note={note} />}
        </List>
      </If>
    </View>
  );
}
