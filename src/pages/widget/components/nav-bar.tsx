// The page's top bar — the four page
// buttons (the first three carry their right-click menus), the title or the
// search field, and the search / manager / hide actions.
//
// The buttons carry their ContextMenu triggers, so the menus open at the
// pointer.
import { effect, signal, Text, View } from "nsh";
import { ContextMenu, Input, MenuItem } from "nsh/base";
import type { InputRef } from "nsh";
import { ui, live, actions } from "../../../state";
import { FabButton } from "../../../components/fab";
import { MaterialIcon } from "../../../components/material-icon";
import { titleCase } from "../../../utils/format";

// The menu popup's look: the palette's accent tokens, so the popup follows
// the theme's colour and lighting like every other themed surface.
export const POPUP_CLASS = "min-w-44 rounded-lg bg-accent p-1 shadow-lg";
// A menu item's look. The text wears the accent-foreground token (the
// palette's readable-on-accent ink), not the `foreground` token: the yellow
// palette keeps dark text in both lightings, which would land dark-on-dark
// on the accent surface in yellow-dark.
export const ITEM_CLASS =
  "flex flex-row items-center gap-2 rounded-md px-3 py-2 cursor-pointer text-accent-foreground hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15";

export function NavBar() {
  const showSearch = signal(false);
  let searchInput: InputRef | undefined;

  // The search field is focused when it opens.
  effect(() => {
    if (showSearch()) {
      searchInput?.focus();
    }
  });

  // The raw route segment the title and the placeholder show: notes-new
  // routes to the notes title.
  const segment = (): string => {
    const page = ui.page();
    return page === "notes-new" ? "notes" : page;
  };
  const searchable = (): boolean => ["clipboard", "notes"].includes(segment());

  const toggleSearch = (): void => {
    const shouldShow = !showSearch();
    showSearch.set(shouldShow);
    if (!shouldShow) {
      ui.search.set("");
    }
  };

  const clearClipboard = (): void => {
    actions.confirm({
      title: "Clear Clipboard",
      message: "Are you sure you want to clear all?",
      onConfirm: () => actions.clear(),
    });
  };

  const deleteAllNotes = (): void => {
    actions.confirm({
      title: "Delete All Notes",
      message: "Are you sure you want to delete all notes?",
      onConfirm: () => actions.deleteAllNotes(),
    });
  };

  const deleteAllFiles = (): void => {
    actions.confirm({
      title: "Delete All Files",
      message: "Are you sure you want to delete all files?",
      onConfirm: () => actions.deleteAllFiles(),
    });
  };

  return (
    <View class="m-1 grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-lg border border-solid bg-slate-50/30 p-1 shadow-lg">
      {/* the page buttons */}
      <View class="flex flex-row items-center gap-1">
        <ContextMenu
          popupClass={POPUP_CLASS}
          trigger={
            <FabButton
              icon="attach_file"
              tooltip="Clipboard history"
              tooltipDelay={1000}
              badge={live.running() ? undefined : "-"}
              onPress={() => ui.page.set("clipboard")}
            />
          }
        >
          <If when={live.running()}>
            <MenuItem class={ITEM_CLASS} onSelect={() => actions.pause()}>
              <MaterialIcon name="pause" />
              <Text>Pause watcher</Text>
            </MenuItem>
            <MenuItem class={ITEM_CLASS} onSelect={clearClipboard}>
              <MaterialIcon name="delete_sweep" />
              <Text>Clear clipboard history</Text>
            </MenuItem>
          </If>
          <If when={!live.running()}>
            <MenuItem class={ITEM_CLASS} onSelect={() => actions.resume()}>
              <MaterialIcon name="play_arrow" />
              <Text>Resume watcher</Text>
            </MenuItem>
            <MenuItem class={ITEM_CLASS} onSelect={clearClipboard}>
              <MaterialIcon name="delete_sweep" />
              <Text>Clear clipboard history</Text>
            </MenuItem>
          </If>
        </ContextMenu>

        <ContextMenu
          popupClass={POPUP_CLASS}
          trigger={
            <FabButton
              icon="notes"
              tooltip="Notes"
              tooltipDelay={1000}
              onPress={() => ui.page.set("notes")}
            />
          }
        >
          <MenuItem
            class={ITEM_CLASS}
            onSelect={() => {
              ui.newNoteEntry.set("");
              ui.page.set("notes-new");
            }}
          >
            <MaterialIcon name="edit_note" />
            <Text>New note</Text>
          </MenuItem>
          <MenuItem class={ITEM_CLASS} onSelect={deleteAllNotes}>
            <MaterialIcon name="delete_sweep" />
            <Text>Delete all notes</Text>
          </MenuItem>
        </ContextMenu>

        <ContextMenu
          popupClass={POPUP_CLASS}
          trigger={
            <FabButton
              icon="folder_copy"
              tooltip="Files"
              tooltipDelay={1000}
              onPress={() => ui.page.set("files")}
            />
          }
        >
          <MenuItem class={ITEM_CLASS} onSelect={deleteAllFiles}>
            <MaterialIcon name="clear_all" />
            <Text>Delete all files</Text>
          </MenuItem>
        </ContextMenu>

        <FabButton
          icon="settings"
          tooltip="Settings"
          tooltipDelay={1000}
          onPress={() => ui.page.set("settings")}
        />
      </View>

      {/* the title, or the search field */}
      <View class="min-w-0 px-2 text-center text-lg font-bold">
        <If
          when={showSearch() && searchable()}
          else={<Text>{titleCase(segment())}</Text>}
        >
          <View
            class="m-0 w-[300px] rounded-lg border border-solid bg-white/35 dark:bg-neutral-700/35"
            style={{
              height: 40,
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 8,
              paddingRight: 4,
            }}
          >
            <Input
              value={ui.search()}
              onChange={(e) => ui.search.set(e.value)}
              placeholder={`Search ${segment()}`}
              ref={(node: InputRef) => {
                searchInput = node;
              }}
              style={{
                flex: 1,
                backgroundColor: "transparent",
                borderWidth: 0,
              }}
            />
            <View
              class="cursor-pointer rounded-md p-1 hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15"
              onPress={() => ui.search.set("")}
            >
              <MaterialIcon name="close" />
            </View>
          </View>
        </If>
      </View>

      {/* the search toggle, the manager and the hide buttons */}
      <View class="flex flex-row items-center justify-end gap-1">
        <If when={searchable()}>
          <FabButton
            icon={showSearch() ? "search_off" : "search"}
            tooltip="Toggle search bar"
            tooltipDelay={1000}
            onPress={toggleSearch}
          />
        </If>
        <FabButton
          icon="more_vert"
          tooltip="Open manager"
          tooltipDelay={1000}
          onPress={() => actions.openManagerWindow()}
        />
        <FabButton
          icon="visibility_off"
          tooltip="Hide widget"
          tooltipDelay={1000}
          onPress={() => actions.hideWindow()}
        />
      </View>
    </View>
  );
}
