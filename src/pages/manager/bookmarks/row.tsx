// One bookmark row — the URL link,
// the favicon + the fetched text, the footer (the timestamp + the item's tag
// swatches) and the action buttons (refresh, QR, expand, more). The row
// lives under the manager only (the widget window has no bookmarks page).
//
// The row's props are thunks: a List cell is recycled for another entry, so
// every read of the entry goes through the thunk inside a binding.
import { Text, View, Scroll, Image, openUrl } from "nsh";
import type { BookmarkItem } from "clipper-native";
import { currentWindow } from "nsh/desktop";
import { ContextMenu, Menu, MenuItem } from "nsh/base";
import { app, actions, windowStateOf } from "../../../state";
import { TagSwatches } from "../../../components/tag-swatches";
import { FabButton } from "../../../components/fab";
import { MaterialIcon } from "../../../components/material-icon";
import { RowCard } from "../../../components/row-card";
import { formatDate } from "../../../utils/format";
import { POPUP_CLASS, MENU_ITEM_CLASS } from "../../../components/classes";

const ITEM_HEIGHT = 140; // the virtualized row height

/** The bookmark's image bytes as a data URI (the nsh `<Image>` takes the
 * data URI directly). The MIME is sniffed from the magic bytes — the
 * fetched favicon could be a PNG, a JPEG, a GIF or an ICO. */
export function bookmarkImageSrc(bytes: Uint8Array | null): string {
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
  entry: () => BookmarkItem;
}

export function BookmarkItem(props: BookmarkItemProps) {
  const win = currentWindow();
  const entry = props.entry;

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
    <RowCard
      height={ITEM_HEIGHT}
      footer={
        <>
          <Text style={{ flexShrink: 0 }}>
            Added: {formatDate(entry().timestamp)}
          </Text>
          <TagSwatches itemKind="bookmark" itemId={() => entry().id} />
        </>
      }
      leading={
        <>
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
        </>
      }
      trailing={
        <>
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
            <MenuItem class={MENU_ITEM_CLASS} onSelect={openTagDialog}>
              <MaterialIcon name="label" />
              <Text>Tags</Text>
            </MenuItem>
            {/* Delete went straight through (no confirmation) */}
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.deleteBookmark(entry().id)}
            >
              <MaterialIcon name="delete" />
              <Text>Delete</Text>
            </MenuItem>
          </Menu>
        </>
      }
    >
      {/* the content: the URL link, then the favicon + the text */}
      <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        <View style={{ flexDirection: "column" }}>
          {/* The URL's right-click menu is a ContextMenu over the URL span
              at its site, so its surface wears the palette's accent tokens
              like every popup. */}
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
              class={MENU_ITEM_CLASS}
              onSelect={() => void openUrl(entry().url)}
            >
              <MaterialIcon name="open_in_new" />
              <Text>Open in browser</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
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
    </RowCard>
  );
}
