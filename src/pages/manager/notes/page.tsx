// The notes list (or the
// new-note editor while the page is notes-new), with the search, the
// new-note and the clear-all actions. The rows are the shared NoteItem and
// the shared NewNote form.
import { computed, signal } from "nsh";
import { currentWindow } from "nsh/desktop";
import { List, Text, View, Scroll } from "nsh";
import { app, actions, type NoteItem } from "../../../state";
import { NoteItem as NoteItemRow } from "../../../components/note-item";
import { NewNote } from "../../../components/new-note";
import { FabButton } from "../../../components/fab";
import { PageHeader } from "../components/page-header";

const ITEM_HEIGHT = 120; // the virtualized row height

export function NotesPage() {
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

  // The page's computed over the notes.
  const filtered = computed(() => {
    const query = searchQuery();
    if (!query) {
      return app.shared.notes;
    }
    return app.shared.notes.filter((note: NoteItem) =>
      matchesSearch(note, query),
    );
  });

  const createNote = (): void => {
    app.widget.newNoteEntry = "";
    app.manager.managerPage = "notes-new";
  };

  const deleteNotes = (): void => {
    actions.confirm(win.id, {
      title: "Clear Notes",
      message: "Are you sure you want to clear all notes?",
      onConfirm: () => actions.deleteAllNotes(),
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
        title="Notes"
        placeholder="Search notes"
        showSearch={showSearch}
        searchQuery={searchQuery}
        onSearchQuery={(value) => searchQuery.set(value)}
        onToggleSearch={toggleSearch}
        actions={
          <>
            <FabButton
              icon="edit_note"
              tooltip="Create a new note"
              onPress={createNote}
            />
            <FabButton
              icon="delete_sweep"
              tooltip="Clear all notes"
              onPress={deleteNotes}
            />
          </>
        }
      />

      {/* the new-note editor replaces the list while the page is notes-new */}
      <If when={app.manager.managerPage === "notes-new"}>
        <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
          <NewNote
            active={() => app.manager.managerPage === "notes-new"}
            onSaved={() => (app.manager.managerPage = "notes")}
            subtitle="Write a note and keep it in your manager list."
          />
        </Scroll>
      </If>
      <If when={app.manager.managerPage !== "notes-new"}>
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

// The search predicate.
function matchesSearch(note: NoteItem, query: string): boolean {
  if (!query) {
    return true;
  }
  return note.entry.toLowerCase().includes(query.toLowerCase());
}
