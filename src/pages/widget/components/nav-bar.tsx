// The page's top bar — the four page
// buttons (the first three carry their right-click menus), the title or the
// search field, and the search / manager / hide actions.
//
// The window's view state (`win`) is a prop: the nav bar routes this window's
// pages, filters this window's search and raises this window's confirmation.
// The buttons carry their ContextMenu triggers, so the menus open at the
// pointer.
import { signal, Text, View } from "nsh";
import { ContextMenu, MenuItem } from "nsh/base";
import { app, actions } from "../../../state";
import type { WindowView } from "../../../state";
import { FabButton } from "../../../components/fab";
import { SearchField } from "../../../components/search-field";
import { Icon } from "nsh-icon";
import {
  Broom,
  BroomSparkles,
  EllipsisVertical,
  EyeOff,
  Folder,
  NotebookPen,
  Paperclip,
  Pause,
  Play,
  Search,
  SearchX,
  Settings,
  StickyNote,
} from "nsh-icon-lucide";
import { titleCase } from "../../../utils/format";
import {
  POPUP_CLASS_ACCENT,
  MENU_ITEM_CLASS_ACCENT,
} from "../../../components/classes";

export interface NavBarProps {
  /** The window's view state (this nav bar's own window). */
  win: WindowView;
}

export function NavBar(props: NavBarProps) {
  const win = props.win;
  const showSearch = signal(false);

  // The raw route segment the title and the placeholder show: notes-new
  // routes to the notes title.
  const segment = (): string => {
    const page = win.page;
    return page === "notes-new" ? "notes" : page;
  };
  const searchable = (): boolean => ["clipboard", "notes"].includes(segment());

  const toggleSearch = (): void => {
    const shouldShow = !showSearch();
    showSearch.set(shouldShow);
    if (!shouldShow) {
      win.search = "";
    }
  };

  const clearClipboard = (): void => {
    win.confirm = {
      title: "Clear Clipboard",
      message: "Are you sure you want to clear all?",
      onConfirm: () => actions.clear(),
    };
  };

  const deleteAllNotes = (): void => {
    win.confirm = {
      title: "Delete All Notes",
      message: "Are you sure you want to delete all notes?",
      onConfirm: () => actions.deleteAllNotes(),
    };
  };

  const deleteAllFiles = (): void => {
    win.confirm = {
      title: "Delete All Files",
      message: "Are you sure you want to delete all files?",
      onConfirm: () => actions.deleteAllFiles(),
    };
  };

  return (
    <View
      class="m-1 grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-lg border border-solid bg-slate-50/30 p-1 shadow-lg"
      style={{ cursor: "move" }}
      desktop={{ windowDrag: true }}
    >
      {/* the page buttons */}
      <View class="flex flex-row items-center gap-1">
        <ContextMenu
          popupClass={POPUP_CLASS_ACCENT}
          trigger={
            <FabButton
              icon={Paperclip}
              tooltip="Clipboard history"
              badge={app.shared.running ? undefined : "-"}
              onPress={() => (win.page = "clipboard")}
            />
          }
        >
          <If when={app.shared.running}>
            <MenuItem
              class={MENU_ITEM_CLASS_ACCENT}
              onSelect={() => actions.pause()}
            >
              <Icon icon={Pause} size={24} />
              <Text>Pause watcher</Text>
            </MenuItem>
            <MenuItem class={MENU_ITEM_CLASS_ACCENT} onSelect={clearClipboard}>
              {/* sweeps the whole history; the row menus' Trash deletes one */}
              <Icon icon={BroomSparkles} size={24} />
              <Text>Clear clipboard history</Text>
            </MenuItem>
          </If>
          <If when={!app.shared.running}>
            <MenuItem
              class={MENU_ITEM_CLASS_ACCENT}
              onSelect={() => actions.resume()}
            >
              <Icon icon={Play} size={24} />
              <Text>Resume watcher</Text>
            </MenuItem>
            <MenuItem class={MENU_ITEM_CLASS_ACCENT} onSelect={clearClipboard}>
              <Icon icon={BroomSparkles} size={24} />
              <Text>Clear clipboard history</Text>
            </MenuItem>
          </If>
        </ContextMenu>

        <ContextMenu
          popupClass={POPUP_CLASS_ACCENT}
          trigger={
            <FabButton
              icon={StickyNote}
              tooltip="Notes"
              onPress={() => (win.page = "notes")}
            />
          }
        >
          <MenuItem
            class={MENU_ITEM_CLASS_ACCENT}
            onSelect={() => {
              win.newNoteEntry = "";
              win.page = "notes-new";
            }}
          >
            <Icon icon={NotebookPen} size={24} />
            <Text>New note</Text>
          </MenuItem>
          <MenuItem class={MENU_ITEM_CLASS_ACCENT} onSelect={deleteAllNotes}>
            <Icon icon={BroomSparkles} size={24} />
            <Text>Delete all notes</Text>
          </MenuItem>
        </ContextMenu>

        <ContextMenu
          popupClass={POPUP_CLASS_ACCENT}
          trigger={
            <FabButton
              // not a copy glyph — a copy icon made the nav button read as a copy action
              icon={Folder}
              tooltip="Files"
              onPress={() => (win.page = "files")}
            />
          }
        >
          <MenuItem class={MENU_ITEM_CLASS_ACCENT} onSelect={deleteAllFiles}>
            {/* Material's clear-all is a broom; Eraser looks wrong */}
            <Icon icon={Broom} size={24} />
            <Text>Delete all files</Text>
          </MenuItem>
        </ContextMenu>

        <FabButton
          icon={Settings}
          tooltip="Settings"
          onPress={() => (win.page = "settings")}
        />
      </View>

      {/* the title, or the search field */}
      <View class="min-w-0 px-2 text-center text-lg font-bold">
        <If
          when={showSearch() && searchable()}
          else={<Text>{titleCase(segment())}</Text>}
        >
          <SearchField
            value={win.search}
            onValue={(value) => (win.search = value)}
            placeholder={`Search ${segment()}`}
            width={300}
          />
        </If>
      </View>

      {/* the search toggle, the manager and the hide buttons */}
      <View class="flex flex-row items-center justify-end gap-1">
        <If when={searchable()}>
          <FabButton
            icon={showSearch() ? SearchX : Search}
            tooltip="Toggle search bar"
            onPress={toggleSearch}
          />
        </If>
        <FabButton
          icon={EllipsisVertical}
          tooltip="Open manager"
          accessibilityLabel="Open manager"
          onPress={() => actions.openManagerWindow()}
        />
        <FabButton
          icon={EyeOff}
          tooltip="Hide widget"
          onPress={() => actions.hideWindow()}
        />
      </View>
    </View>
  );
}
