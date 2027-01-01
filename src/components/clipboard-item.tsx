// One clipboard history row — the
// content (text parts with their URL links, or the image), the footer (the
// timestamp + the item's tag swatches) and the action buttons.
//
// The window's view state (`win`) is a prop: the row writes this window's
// own expanded dialog, tag dialog and note route, so a row in one window
// never pops a view in the other. The entry itself is a thunk — a List cell
// is recycled for another entry, so every read of it goes through the thunk
// inside a binding.
import { computed, Text, Scroll, Image } from "nsh";
import { imageSrc } from "../utils/images";
import type { ClipboardEvent } from "clipper-native";
import { Menu, MenuItem } from "nsh/base";
import { actions } from "../state";
import type { WindowView } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { Icon } from "nsh-icon";
import {
  Copy,
  EllipsisVertical,
  Expand,
  ExternalLink,
  Save,
  Tag,
  Trash,
} from "nsh-icon-lucide";
import { RowCard } from "./row-card";
import { UrlParts } from "./url-parts";
import { processBytes, asPlainText } from "../utils/text";
import { formatDate } from "../utils/format";
import { POPUP_CLASS, MENU_ITEM_CLASS } from "./classes";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface ClipboardItemProps {
  /** The window's view state (this row's own window). */
  win: WindowView;
  /** The entry, as a thunk (the List row's item). */
  entry: () => ClipboardEvent;
}

export function ClipboardItem(props: ClipboardItemProps) {
  const win = props.win;
  const entry = props.entry;

  // The text entry's parts (plain text + URL spans). Empty for images.
  const parts = computed(() => {
    const current = entry();
    if (current.kind !== "text") {
      return [];
    }
    return processBytes(current.entry);
  });

  // The expanded view renders in this window only (the row's own window).
  const openExpandedView = (): void => {
    win.expandedEntry = entry();
  };

  const openTagDialog = (): void => {
    win.tagDialog = { itemKind: "clipboard", itemId: entry().id };
  };

  // The save-as-note routes to this window's own notes-new page.
  const saveAsNote = (): void => {
    win.newNoteEntry = asPlainText(entry().entry);
    win.page = "notes-new";
  };

  return (
    <RowCard
      height={ITEM_HEIGHT}
      footer={
        <>
          <Text style={{ flexShrink: 0 }}>
            Added: {formatDate(entry().timestamp)}
          </Text>
          <TagSwatches itemKind="clipboard" itemId={() => entry().id} />
        </>
      }
      leading={
        <>
          <FabButton
            icon={Expand}
            tooltip="Expand"
            onPress={openExpandedView}
            accessibilityLabel="Expand clipboard item"
          />
          <If
            when={entry().kind === "text"}
            else={
              <FabButton
                icon={ExternalLink}
                tooltip="Open image"
                onPress={() => actions.open(entry().id)}
              />
            }
          >
            <FabButton
              icon={Save}
              tooltip="Save as note"
              onPress={saveAsNote}
            />
          </If>
        </>
      }
      trailing={
        <>
          <FabButton
            icon={Copy}
            tooltip="Copy"
            onPress={() => actions.copy(entry().id)}
          />
          <Menu
            popupClass={POPUP_CLASS}
            popupStartingClass="opacity-0"
            trigger={
              <FabButton
                icon={EllipsisVertical}
                tooltip="More actions"
                accessibilityLabel="More clipboard actions"
              />
            }
          >
            <MenuItem class={MENU_ITEM_CLASS} onSelect={openTagDialog}>
              <Icon icon={Tag} size={24} />
              <Text>Tags</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.delete(entry().id)}
            >
              <Icon icon={Trash} size={24} />
              <Text>Delete</Text>
            </MenuItem>
          </Menu>
        </>
      }
    >
      {/* the content */}
      <If
        when={entry().kind === "text"}
        else={
          <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            <Image
              src={imageSrc(entry().entry)}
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
            <UrlParts parts={parts} />
          </Text>
        </Scroll>
      </If>
    </RowCard>
  );
}
