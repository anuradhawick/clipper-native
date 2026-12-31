// One note row — the content (the note
// text's parts with their URL links, or the editor while editing), the footer
// (the created/updated times + the note's tag swatches) and the actions.
//
// The row's props are thunks: a List cell is recycled for another note, so
// every read goes through the thunk inside a binding.
import { computed, linkedSignal, Text, View, Scroll } from "nsh";
import type { NoteItem } from "clipper-native";
import { Editor, Menu, MenuItem } from "nsh/base";
import { currentWindow } from "nsh/desktop";
import { app, actions, windowStateOf } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { MaterialIcon } from "./material-icon";
import { RowCard } from "./row-card";
import { UrlParts } from "./url-parts";
import { processText } from "../utils/text";
import { formatDate } from "../utils/format";
import { POPUP_CLASS, MENU_ITEM_CLASS } from "./classes";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface NoteItemProps {
  /** The note, as a thunk (the List row's item). */
  note: () => NoteItem;
}

export function NoteItem(props: NoteItemProps) {
  const note = props.note;

  // The window this row draws in: the expanded view renders only in the
  // window whose row asked for it. Captured while rendering —
  // `currentWindow()` is only meaningful in a component's body, as the nsh
  // docs say.
  const win = currentWindow();

  // A recycled cell shows another note: leave edit mode, so the old note's
  // draft cannot be saved onto the new one. The linked signals re-seat to
  // false/"" whenever the row's note identity changes —
  // the sanctioned way to follow a value (a signal written in an effect
  // makes the graph run again from inside a run).
  const editable = linkedSignal(() => {
    note().id;
    return false;
  });
  const draft = linkedSignal(() => {
    note().id;
    return "";
  });

  // The note text's parts (plain text + URL spans). The URL's right-click
  // menu is a ContextMenu over the URL span at its site, so its surface wears
  // the palette's accent tokens like every popup.
  const parts = computed(() => processText(note().entry));

  const startEditing = (): void => {
    draft.set(note().entry);
    editable.set(true);
  };

  const saveNote = (): void => {
    editable.set(false);
    void actions.updateNote(note().id, draft());
  };

  // The expanded view renders in this window only: stamp which window asked
  // for it, then the note.
  const openExpandedView = (): void => {
    app.widget.expandedNoteSource = win.id;
    app.widget.expandedNote = note();
  };

  const openTagDialog = (): void => {
    windowStateOf(win.id).tagDialog = { itemKind: "note", itemId: note().id };
  };

  return (
    <RowCard
      height={ITEM_HEIGHT}
      footer={
        <>
          <If when={note().updated_time}>
            <Text style={{ flexShrink: 0 }}>
              Updated: {formatDate(note().updated_time)}
            </Text>
          </If>
          <Text style={{ flexShrink: 0 }}>
            Created: {formatDate(note().created_time)}
          </Text>
          <TagSwatches itemKind="note" itemId={() => note().id} />
        </>
      }
      leading={
        <>
          <FabButton
            icon="zoom_out_map"
            tooltip="Expand"
            onPress={openExpandedView}
            accessibilityLabel="Expand note"
          />
          <If
            when={editable()}
            else={
              <FabButton
                icon="edit"
                tooltip="Edit note"
                onPress={startEditing}
              />
            }
          >
            <FabButton icon="save" tooltip="Save note" onPress={saveNote} />
          </If>
        </>
      }
      trailing={
        <>
          <FabButton
            icon="content_copy"
            tooltip="Copy"
            disabled={editable()}
            onPress={() => actions.copyNote(note().id)}
          />
          <Menu
            popupClass={POPUP_CLASS}
            popupStartingClass="opacity-0"
            trigger={
              <FabButton
                icon="more_vert"
                tooltip="More actions"
                accessibilityLabel="More note actions"
              />
            }
          >
            <MenuItem
              class={MENU_ITEM_CLASS}
              disabled={editable()}
              onSelect={openTagDialog}
            >
              <MaterialIcon name="label" />
              <Text>Tags</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.deleteNote(note().id)}
            >
              <MaterialIcon name="delete" />
              <Text>Delete</Text>
            </MenuItem>
          </Menu>
        </>
      }
    >
      {/* the content: the editor while editing, the parts otherwise */}
      <If
        when={editable()}
        else={
          <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            <Text class="font-mono" style={{ width: "100%" }}>
              <UrlParts parts={parts} />
            </Text>
          </Scroll>
        }
      >
        <View
          class="rounded-lg border border-dashed border-slate-400/70 bg-white/35"
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 12,
          }}
        >
          <Editor
            value={draft()}
            onChange={(event) => draft.set(event.value)}
            lineNumbers={false}
            softWrap
            autoFocus
            activeLine={false}
            style={{ flex: 1, minWidth: 0, minHeight: 0 }}
          />
        </View>
      </If>
    </RowCard>
  );
}
