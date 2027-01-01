// The notes list with its
// search and the new-note editor. The rows are the shared NoteItem and the
// shared NewNote form, which write this window's own view state (`win`).
import type { NoteItem } from "clipper-native";
import { List, Text, View, Scroll } from "nsh";
import { app, actions } from "../../../state";
import type { WindowView } from "../../../state";
import { matchesNote } from "../../../utils/search";
import { NoteItem as NoteItemRow } from "../../../components/note-item";
import { NewNote } from "../../../components/new-note";
import { FabButton } from "../../../components/fab";
import { BroomSparkles, NotebookPen } from "nsh-icon-lucide";
import { PageHeader } from "../components/page-header";
import { useSearchableList } from "../components/use-searchable-list";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface NotesPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function NotesPage(props: NotesPageProps) {
  const win = props.win;
  const list = useSearchableList(() => app.shared.notes, matchesNote);

  const createNote = (): void => {
    win.newNoteEntry = "";
    win.page = "notes-new";
  };

  const deleteNotes = (): void => {
    win.confirm = {
      title: "Clear Notes",
      message: "Are you sure you want to clear all notes?",
      onConfirm: () => actions.deleteAllNotes(),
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
        title="Notes"
        placeholder="Search notes"
        showSearch={list.showSearch}
        searchQuery={list.searchQuery}
        onSearchQuery={(value) => list.searchQuery.set(value)}
        onToggleSearch={list.toggleSearch}
        actions={
          <>
            <FabButton
              icon={NotebookPen}
              tooltip="Create a new note"
              onPress={createNote}
            />
            <FabButton
              icon={BroomSparkles}
              tooltip="Clear all notes"
              onPress={deleteNotes}
            />
          </>
        }
      />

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
          each={list.filtered()}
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
