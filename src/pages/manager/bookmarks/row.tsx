// One bookmark row — the URL link,
// the favicon + the fetched text, the footer (the timestamp + the item's tag
// swatches) and the action buttons (refresh, QR, expand, more). The row
// lives under the manager only (the widget window has no bookmarks page).
//
// The row's props are thunks: a List cell is recycled for another entry, so
// every read of the entry goes through the thunk inside a binding.
import { Text, View, Scroll, Image, openUrl } from "nsh";
import { currentWindow } from "nsh/desktop";
import { ContextMenu, Menu, MenuItem } from "nsh/base";
import {
  app,
  actions,
  windowStateOf,
  type BookmarkEntry,
} from "../../../state";
import { TagSwatches } from "../../../components/tag-swatches";
import { FabButton } from "../../../components/fab";
import { MaterialIcon } from "../../../components/material-icon";
import { formatDate } from "../../../utils/format";

const ITEM_HEIGHT = 140; // the virtualized row height

// The popup's first frame is hidden and faded in: the anchored popup
// surface is committed before its anchor rect lands (a frame of
// misplacement), so the entrance motion masks the flick.
const POPUP_CLASS =
  "min-w-44 rounded-lg bg-white p-1 shadow-lg dark:bg-neutral-800 transition-opacity duration-150";
const ITEM_CLASS =
  "flex flex-row items-center gap-2 rounded-md px-3 py-2 cursor-pointer hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15";

/** The bookmark's image bytes as a data URI (the nsh `<Image>` takes the
 * data URI directly). The MIME is sniffed from the magic bytes — the
 * fetched favicon could be a PNG, a JPEG, a GIF or an ICO. */
export function bookmarkImageSrc(bytes: number[] | null): string {
  if (!bytes || bytes.length === 0) {
    return "";
  }
  let mime = "image/png";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    mime = "image/jpeg";
  } else if (bytes.length > 3 && bytes[0] === 0x47 && bytes[1] === 0x49) {
    mime = "image/gif";
  } else if (bytes.length > 4 && bytes[0] === 0x00 && bytes[1] === 0x00) {
    mime = "image/x-icon";
  }
  // Chunked: the bytes spread into fromCharCode a chunk at a time (a large
  // favicon would overflow the call stack in one go).
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.slice(i, i + CHUNK));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

export interface BookmarkItemProps {
  /** The bookmark, as a thunk (the List row's item). */
  entry: () => BookmarkEntry;
}

export function BookmarkItem(props: BookmarkItemProps) {
  const win = currentWindow();
  const entry = props.entry;

  // The URL's right-click menu is a ContextMenu over the URL span at its
  // site, so its surface wears the palette's accent tokens like every popup.

  const openExpandedView = (): void => {
    app.manager.expandedBookmark = entry();
  };

  const openTagDialog = (): void => {
    windowStateOf(win.id).tagDialog = {
      itemKind: "bookmark",
      itemId: entry().id,
    };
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
          <TagSwatches itemKind="bookmark" itemId={() => entry().id} />
        </View>

        {/* the content: the URL link, then the favicon + the text */}
        <View class="mb-4 flex-1 min-h-0 overflow-hidden rounded-lg p-2">
          <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            <View style={{ flexDirection: "column" }}>
              <ContextMenu
                popupClass={POPUP_CLASS}
                trigger={
                  <Text
                    class="font-mono cursor-pointer italic underline"
                    onPress={() => void openUrl(entry().url)}
                  >
                    {entry().url}
                  </Text>
                }
              >
                <MenuItem
                  class={ITEM_CLASS}
                  onSelect={() => void openUrl(entry().url)}
                >
                  <MaterialIcon name="open_in_new" />
                  <Text>Open in browser</Text>
                </MenuItem>
                <MenuItem
                  class={ITEM_CLASS}
                  onSelect={() => actions.openQrViewer(entry().url)}
                >
                  <MaterialIcon name="qr_code" />
                  <Text>Show QR code</Text>
                </MenuItem>
              </ContextMenu>
              <If when={(entry().image?.length ?? 0) > 0}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 8,
                    marginTop: 4,
                    marginBottom: 4,
                  }}
                >
                  <Image
                    src={bookmarkImageSrc(entry().image)}
                    style={{
                      maxWidth: 180,
                      height: "auto",
                      objectFit: "contain",
                    }}
                    accessibilityLabel="Image"
                  />
                  <Text
                    class="text-sm text-slate-800"
                    style={{
                      flexShrink: 1,
                      minWidth: 0,
                    }}
                  >
                    {entry().text}
                  </Text>
                </View>
              </If>
            </View>
          </Scroll>
        </View>

        {/* the action buttons */}
        <View class="mt-3 flex flex-row justify-end gap-1">
          <View class="flex w-[50px] flex-col items-center gap-2">
            <FabButton
              icon="refresh"
              tooltip="Refresh metadata"
              onPress={() => void actions.updateBookmark(entry().id)}
              accessibilityLabel="Refresh bookmark metadata"
            />
            <FabButton
              icon="qr_code_2"
              tooltip="Show QR code"
              onPress={() => actions.openQrViewer(entry().url)}
              accessibilityLabel="Show bookmark QR code"
            />
          </View>
          <View class="flex w-[50px] flex-col gap-2">
            <FabButton
              icon="zoom_out_map"
              tooltip="Expand"
              onPress={openExpandedView}
              accessibilityLabel="Expand bookmark preview"
            />
            <Menu
              popupClass={POPUP_CLASS}
              popupStartingClass="opacity-0"
              trigger={
                <FabButton
                  icon="more_vert"
                  tooltip="More actions"
                  accessibilityLabel="More bookmark actions"
                />
              }
            >
              <MenuItem class={ITEM_CLASS} onSelect={openTagDialog}>
                <MaterialIcon name="label" />
                <Text>Tags</Text>
              </MenuItem>
              {/* Delete went straight through (no confirmation) */}
              <MenuItem
                class={ITEM_CLASS}
                onSelect={() => actions.deleteBookmark(entry().id)}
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
