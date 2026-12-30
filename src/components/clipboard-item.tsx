// One clipboard history row — the
// content (text parts with their URL links, or the image), the footer (the
// timestamp + the item's tag swatches) and the action buttons.
//
// The row's props are thunks: a List cell is recycled for another entry, so
// every read of the entry goes through the thunk inside a binding.
import { computed, signal, Text, View, Scroll, Image, openUrl } from "nsh";
import { ContextMenu, Menu, MenuItem } from "nsh/base";
import { currentWindow } from "nsh/desktop";
import { app, actions, windowStateOf, type ClipperEntry } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { MaterialIcon } from "./material-icon";
import { processBytes, asPlainText } from "../utils/text";
import { formatDate } from "../utils/format";

const ITEM_HEIGHT = 120; // the virtualized row height

// The menus' popup look and an item's look.
// The popup's first frame is hidden and faded in: the anchored popup
// surface is committed before its anchor rect lands (a frame of
// misplacement), so the entrance motion masks the flick.
const POPUP_CLASS =
  "min-w-44 rounded-lg bg-white p-1 shadow-lg dark:bg-neutral-800 transition-opacity duration-150";
const ITEM_CLASS =
  "flex flex-row items-center gap-2 rounded-md px-3 py-2 cursor-pointer hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15";

export interface ClipboardItemProps {
  /** The entry, as a thunk (the List row's item). */
  entry: () => ClipperEntry;
}

export function ClipboardItem(props: ClipboardItemProps) {
  const entry = props.entry;

  // The window this row draws in: the manager window's rows save their note
  // to the manager's notes page, the widget's to its own (the shared state
  // serves every window; only the page signal to switch differs). Captured
  // while rendering — `currentWindow()` is only meaningful in a component's
  // body, as the nsh docs say.
  const win = currentWindow();

  // The text entry's parts (plain text + URL spans). Empty for images.
  const parts = computed(() => {
    const current = entry();
    if (current.kind !== "Text") {
      return [];
    }
    return processBytes(current.entry as number[]);
  });

  // The URL's right-click menu is a ContextMenu over the URL span at its
  // site, so its surface wears the palette's accent tokens like every popup.

  // The expanded view renders in this window only: stamp which window asked
  // for it, then the entry.
  const openExpandedView = (): void => {
    app.widget.expandedEntrySource = win.id;
    app.widget.expandedEntry = entry();
  };

  const openTagDialog = (): void => {
    windowStateOf(win.id).tagDialog = {
      itemKind: "clipboard",
      itemId: entry().id,
    };
  };

  const saveAsNote = (): void => {
    app.widget.newNoteEntry = asPlainText(entry().entry as number[]);
    if (win.id === "main") {
      app.widget.page = "notes-new";
    } else {
      app.manager.managerPage = "notes-new";
    }
  };

  return (
    <View style={{ height: ITEM_HEIGHT, paddingBottom: 4, minWidth: 0 }}>
      <View class="relative m-1 mt-0 flex h-full min-w-0 overflow-hidden rounded-lg border border-solid bg-slate-50/30 shadow-lg">
        {/* the footer: the timestamp + the tag swatches, over the card's bottom */}
        <View
          class="text-xs text-slate-700 dark:text-slate-300"
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 108, // clear of the action buttons
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            overflow: "hidden",
            paddingHorizontal: 12,
          }}
        >
          <Text style={{ flexShrink: 0 }}>
            Added: {formatDate(entry().timestamp)}
          </Text>
          <TagSwatches itemKind="clipboard" itemId={() => entry().id} />
        </View>

        {/* the content */}
        <View class="mb-4 flex-1 min-h-0 overflow-hidden rounded-lg p-2">
          <If
            when={entry().kind === "Text"}
            else={
              <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
                <Image
                  src={`data:image/png;base64,${entry().entry}`}
                  style={{
                    width: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                  }}
                  accessibilityLabel="Image"
                />
              </Scroll>
            }
          >
            <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
              {/* one paragraph: the parts are its spans, so they flow inline
                  and a long URL breaks between characters at the box's width */}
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
                          onSelect={() => actions.openQrViewer(part().content)}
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
          </If>
        </View>

        {/* the action buttons */}
        <View class="mt-3 flex flex-row justify-end gap-1">
          <View class="flex w-[50px] flex-col items-center gap-2">
            <FabButton
              icon="zoom_out_map"
              tooltip="Expand"
              onPress={openExpandedView}
              accessibilityLabel="Expand clipboard item"
            />
            <If
              when={entry().kind === "Text"}
              else={
                <FabButton
                  icon="open_in_new"
                  tooltip="Open image"
                  onPress={() => actions.open(entry().id)}
                />
              }
            >
              <FabButton
                icon="save"
                tooltip="Save as note"
                onPress={saveAsNote}
              />
            </If>
          </View>
          <View class="flex w-[50px] flex-col gap-2">
            <FabButton
              icon="content_copy"
              tooltip="Copy"
              onPress={() => actions.copy(entry().id)}
            />
            <Menu
              popupClass={POPUP_CLASS}
              popupStartingClass="opacity-0"
              trigger={
                <FabButton
                  icon="more_vert"
                  tooltip="More actions"
                  accessibilityLabel="More clipboard actions"
                />
              }
            >
              <MenuItem class={ITEM_CLASS} onSelect={openTagDialog}>
                <MaterialIcon name="label" />
                <Text>Tags</Text>
              </MenuItem>
              <MenuItem
                class={ITEM_CLASS}
                onSelect={() => actions.delete(entry().id)}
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
