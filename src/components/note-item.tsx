// One note row — the content (the note
// text's parts with their URL links, or the editor while editing), the footer
// (the created/updated times + the note's tag swatches) and the actions.
//
// The row's props are thunks: a List cell is recycled for another note, so
// every read goes through the thunk inside a binding.
import { computed, linkedSignal, Text, View, Scroll, openUrl } from "nsh";
import { ContextMenu, Editor, Menu, MenuItem } from "nsh/base";
import { currentWindow } from "nsh/desktop";
import { app, actions, windowStateOf, type NoteItem } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { MaterialIcon } from "./material-icon";
import { processText } from "../utils/text";
import { formatDate } from "../utils/format";

const ITEM_HEIGHT = 120; // the virtualized row height

// The popup's first frame is hidden and faded in: the anchored popup
// surface is committed before its anchor rect lands (a frame of
// misplacement), so the entrance motion masks the flick.
const POPUP_CLASS =
  "min-w-44 rounded-lg bg-white p-1 shadow-lg dark:bg-neutral-800 transition-opacity duration-150";
const ITEM_CLASS =
  "flex flex-row items-center gap-2 rounded-md px-3 py-2 cursor-pointer hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15";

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
    <View style={{ height: ITEM_HEIGHT, paddingBottom: 4, minWidth: 0 }}>
      <View class="relative m-1 mt-0 flex h-full min-w-0 overflow-hidden rounded-lg border border-solid bg-slate-50/30 shadow-lg">
        {/* the footer: the times + the tag swatches */}
        <View
          class="text-xs text-slate-700 dark:text-slate-300"
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 108,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            overflow: "hidden",
            paddingHorizontal: 12,
          }}
        >
          <If when={note().updated_time}>
            <Text style={{ flexShrink: 0 }}>
              Updated: {formatDate(note().updated_time)}
            </Text>
          </If>
          <Text style={{ flexShrink: 0 }}>
            Created: {formatDate(note().created_time)}
          </Text>
          <TagSwatches itemKind="note" itemId={() => note().id} />
        </View>

        {/* the content: the editor while editing, the parts otherwise */}
        <View class="mb-4 flex min-h-0 flex-1 overflow-hidden rounded-lg p-2">
          <If
            when={editable()}
            else={
              <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
                <Text class="font-mono" style={{ width: "100%" }}>
                  <Each of={parts()} key="index">
                    {(part) =>
                      part().type === "text" ? (
                        <Text>{part().content}</Text>
                      ) : (
                        <ContextMenu
                          popupClass={POPUP_CLASS}
                          trigger={
                            <Text
                              class="cursor-pointer italic underline"
                              onPress={() => void openUrl(part().content)}
                            >
                              {part().content}
                            </Text>
                          }
                        >
                          <MenuItem
                            class={ITEM_CLASS}
                            onSelect={() => void openUrl(part().content)}
                          >
                            <MaterialIcon name="open_in_new" />
                            <Text>Open in browser</Text>
                          </MenuItem>
                          <MenuItem
                            class={ITEM_CLASS}
                            onSelect={() =>
                              actions.openQrViewer(part().content)
                            }
                          >
                            <MaterialIcon name="qr_code" />
                            <Text>Show QR code</Text>
                          </MenuItem>
                        </ContextMenu>
                      )
                    }
                  </Each>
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
        </View>

        {/* the action buttons */}
        <View class="mt-3 flex flex-row justify-end gap-1">
          <View class="flex w-[50px] flex-col items-center gap-2">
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
          </View>
          <View class="flex w-[50px] flex-col gap-2">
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
                class={ITEM_CLASS}
                disabled={editable()}
                onSelect={openTagDialog}
              >
                <MaterialIcon name="label" />
                <Text>Tags</Text>
              </MenuItem>
              <MenuItem
                class={ITEM_CLASS}
                onSelect={() => actions.deleteNote(note().id)}
              >
                <MaterialIcon name="delete" />
                <Text>Delete</Text>
              </MenuItem>
            </Menu>
          </View>
        </View>
      </View>
    </View>
  );
}
