// The notes list (or the new-note
// editor while the route is notes-new). The nav bar's search query filters
// the notes; the list virtualizes at 120px rows. The rows are the shared
// NoteItem and the shared NewNote form, which write this window's own view
// state (`win`).
import { computed } from "nsh";
import type { NoteItem } from "clipper-native";
import { List, Text, View, Scroll } from "nsh";
import { app } from "../../../state";
import type { WindowView } from "../../../state";
import { matchesNote } from "../../../utils/search";
import { NoteItem as NoteItemRow } from "../../../components/note-item";
import { NewNote } from "../../../components/new-note";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface NotesPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function NotesPage(props: NotesPageProps) {
  const win = props.win;

  // The nav bar's single search signal, filtered here.
  const filtered = computed(() => {
    const query = win.search;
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
      <If when={win.page === "notes-new"}>
        <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
          <NewNote
            win={win}
            active={() => win.page === "notes-new"}
            onSaved={() => (win.page = "notes")}
            subtitle="Write a note and keep it in your notes list."
          />
        </Scroll>
      </If>
      <If when={win.page !== "notes-new"}>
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
          {(note) => <NoteItemRow win={win} note={note} />}
        </List>
      </If>
    </View>
  );
}
