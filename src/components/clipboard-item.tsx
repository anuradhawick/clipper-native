// One clipboard history row — the
// content (text parts with their URL links, or the image), the footer (the
// timestamp + the item's tag swatches) and the action buttons.
//
// The row's props are thunks: a List cell is recycled for another entry, so
// every read of the entry goes through the thunk inside a binding.
import { computed, Text, Scroll, Image } from "nsh";
import type { ClipboardEventJson } from "clipper-native";
import { Menu, MenuItem } from "nsh/base";
import { currentWindow } from "nsh/desktop";
import { app, actions, windowStateOf } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { MaterialIcon } from "./material-icon";
import { RowCard } from "./row-card";
import { UrlParts } from "./url-parts";
import { processBytes, asPlainText } from "../utils/text";
import { formatDate } from "../utils/format";
import { POPUP_CLASS, MENU_ITEM_CLASS } from "./classes";

const ITEM_HEIGHT = 120; // the virtualized row height

export interface ClipboardItemProps {
  /** The entry, as a thunk (the List row's item). */
  entry: () => ClipboardEventJson;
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
    return processBytes(current.entry as Uint8Array);
  });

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
    app.widget.newNoteEntry = asPlainText(entry().entry as Uint8Array);
    if (win.id === "main") {
      app.widget.page = "notes-new";
    } else {
      app.manager.managerPage = "notes-new";
    }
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
        </>
      }
      trailing={
        <>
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
            <MenuItem class={MENU_ITEM_CLASS} onSelect={openTagDialog}>
              <MaterialIcon name="label" />
              <Text>Tags</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.delete(entry().id)}
            >
              <MaterialIcon name="delete" />
              <Text>Delete</Text>
            </MenuItem>
          </Menu>
        </>
      }
    >
      {/* the content */}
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
            <UrlParts parts={parts} />
          </Text>
        </Scroll>
      </If>
    </RowCard>
  );
}
