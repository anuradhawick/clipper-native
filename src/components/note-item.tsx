// One note row — the content (the note
// text's parts with their URL links, or the editor while editing), the footer
// (the created/updated times + the note's tag swatches) and the actions.
//
// The window's view state (`win`) is a prop: the row writes this window's
// own expanded dialog and tag dialog. The note itself is a thunk — a List
// cell is recycled for another note, so every read goes through the thunk
// inside a binding.
import { computed, linkedSignal, Text, View, Scroll } from "nsh";
import type { NoteItem } from "clipper-native";
import { Editor, Menu, MenuItem } from "nsh/base";
import { actions } from "../state";
import type { WindowView } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { Icon } from "nsh-icon";
import {
  Copy,
  EllipsisVertical,
  Expand,
  Save,
  SquarePen,
  Tag,
  Trash,
} from "nsh-icon-lucide";
import { RowCard } from "./row-card";
import { UrlParts } from "./url-parts";
import { processText } from "../utils/text";
import { formatDate } from "../utils/format";
import { POPUP_CLASS, MENU_ITEM_CLASS } from "./classes";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface NoteItemProps {
  /** The window's view state (this row's own window). */
  win: WindowView;
  /** The note, as a thunk (the List row's item). */
  note: () => NoteItem;
}

export function NoteItem(props: NoteItemProps) {
  const win = props.win;
  const note = props.note;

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
    actions.updateNote(note().id, draft());
  };

  // The expanded view renders in this window only (the row's own window).
  const openExpandedView = (): void => {
    win.expandedNote = note();
  };

  const openTagDialog = (): void => {
    win.tagDialog = { itemKind: "note", itemId: note().id };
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
            icon={Expand}
            tooltip="Expand"
            onPress={openExpandedView}
            accessibilityLabel="Expand note"
          />
          <If
            when={editable()}
            else={
              <FabButton
                icon={SquarePen}
                tooltip="Edit note"
                onPress={startEditing}
              />
            }
          >
            <FabButton icon={Save} tooltip="Save note" onPress={saveNote} />
          </If>
        </>
      }
      trailing={
        <>
          <FabButton
            icon={Copy}
            tooltip="Copy"
            disabled={editable()}
            onPress={() => actions.copyNote(note().id)}
          />
          <Menu
            popupClass={POPUP_CLASS}
            popupStartingClass="opacity-0"
            trigger={
              <FabButton
                icon={EllipsisVertical}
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
              <Icon icon={Tag} size={24} />
              <Text>Tags</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.deleteNote(note().id)}
            >
              <Icon icon={Trash} size={24} />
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
            minHeight: 0,
            flexDirection: "column",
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
