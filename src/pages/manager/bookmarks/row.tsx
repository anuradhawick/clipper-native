// One bookmark row — the URL link,
// the favicon + the fetched text, the footer (the timestamp + the item's tag
// swatches) and the action buttons (refresh, QR, expand, more). The row
// lives under the manager only (the widget window has no bookmarks page).
//
// The window's view state (`win`) is a prop: the row writes this window's
// own expanded dialog and tag dialog. The row's props are thunks: a List
// cell is recycled for another entry, so every read of the entry goes
// through the thunk inside a binding.
import { Text, View, Scroll, Image, openUrl } from "nsh";
import type { BookmarkItem } from "clipper-native";
import { ContextMenu, Menu, MenuItem } from "nsh/base";
import { actions } from "../../../state";
import type { WindowView } from "../../../state";
import { TagSwatches } from "../../../components/tag-swatches";
import { FabButton } from "../../../components/fab";
import { Icon } from "nsh-icon";
import {
  EllipsisVertical,
  Expand,
  ExternalLink,
  QrCode,
  RefreshCw,
  Tag,
  Trash,
} from "nsh-icon-lucide";
import { RowCard } from "../../../components/row-card";
import { formatDate } from "../../../utils/format";
import { imageSrc } from "../../../utils/images";
import { POPUP_CLASS, MENU_ITEM_CLASS } from "../../../components/classes";

const ITEM_HEIGHT = 140; // the virtualized row height

export interface BookmarkItemProps {
  /** The window's view state (this row's own window). */
  win: WindowView;
  /** The bookmark, as a thunk (the List row's item). */
  entry: () => BookmarkItem;
}

export function BookmarkItem(props: BookmarkItemProps) {
  const win = props.win;
  const entry = props.entry;

  // The expanded view renders in this window only (the row's own window).
  const openExpandedView = (): void => {
    win.expandedBookmark = entry();
  };

  const openTagDialog = (): void => {
    win.tagDialog = { itemKind: "bookmark", itemId: entry().id };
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
            icon={RefreshCw}
            tooltip="Refresh metadata"
            onPress={() => void actions.updateBookmark(entry().id)}
            accessibilityLabel="Refresh bookmark metadata"
          />
          <FabButton
            icon={QrCode}
            tooltip="Show QR code"
            onPress={() => actions.openQrViewer(entry().url)}
            accessibilityLabel="Show bookmark QR code"
          />
        </>
      }
      trailing={
        <>
          <FabButton
            icon={Expand}
            tooltip="Expand"
            onPress={openExpandedView}
            accessibilityLabel="Expand bookmark preview"
          />
          <Menu
            popupClass={POPUP_CLASS}
            popupStartingClass="opacity-0"
            trigger={
              <FabButton
                icon={EllipsisVertical}
                tooltip="More actions"
                accessibilityLabel="More bookmark actions"
              />
            }
          >
            <MenuItem class={MENU_ITEM_CLASS} onSelect={openTagDialog}>
              <Icon icon={Tag} size={24} />
              <Text>Tags</Text>
            </MenuItem>
            {/* Delete went straight through (no confirmation) */}
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.deleteBookmark(entry().id)}
            >
              <Icon icon={Trash} size={24} />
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
              <Icon icon={ExternalLink} size={24} />
              <Text>Open in browser</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.openQrViewer(entry().url)}
            >
              <Icon icon={QrCode} size={24} />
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
                src={imageSrc(entry().image)}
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
