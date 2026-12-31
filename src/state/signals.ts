// The app's state, as stores: the widget window's view state, the manager
// window's view state and the app-wide state, each a record of signals (and
// the theme computeds) exposed as plain properties by `store()`. A read of a
// property inside a component body tracks the signal, a write through the
// property schedules the re-render. The root is one module-scope singleton:
// signal creation is not bound to a component or a runtime, so the state
// exists as soon as the module is evaluated.
//
// Every window shares the one state — signals and modules are engine-wide,
// so no window messaging exists.

import { computed, signal } from "nsh";
import type {
  BookmarkItem,
  ClipboardEvent,
  FileEntry,
  FilterItem,
  NoteItem,
  SettingsEntry,
  TagItem,
  TaggedItem,
} from "clipper-native";
import {
  ConfirmData,
  ManagerPage,
  Page,
  TagDialogData,
  ToastData,
  defaultSettings,
} from "./types";
import { ColorPreference, LightingPreference } from "../utils/themes";
import { store } from "./store";

// The per-window dialogs both window states carry: the tag dialog and the
// action confirmation. They are this window's own — the dialog shows in the
// window whose row asked for it.
export type WindowDialogs = {
  tagDialog: TagDialogData | null;
  confirm: ConfirmData | null;
};

// The expanded-item dialogs' open state: the item and the window id that
// asked for it, as one value — the view renders only in that window, so
// expanding a row in one window never pops the view in the other, and
// opening and closing are atomic (no half-set pair).
export interface ExpandedEntryData {
  entry: ClipboardEvent;
  source: string;
}
export interface ExpandedNoteData {
  note: NoteItem;
  source: string;
}

// The widget window's view state: which page routes, the nav-bar search,
// the drop overlay and the expanded-item dialogs it shows.
let dragClearTimer: ReturnType<typeof setTimeout> | undefined;

export const widget = store(
  {
    /** The routed page. */
    page: signal<Page>("clipboard"),
    /** The nav-bar search query. */
    search: signal(""),
    /** OS files are being dragged over the window. */
    dragOverlay: signal(false),
    /** The new-note editor's prefill. */
    newNoteEntry: signal(""),
    /** The expanded clipboard item dialog's state, or null. */
    expandedEntry: signal<ExpandedEntryData | null>(null),
    /** The expanded note dialog's state, or null. */
    expandedNote: signal<ExpandedNoteData | null>(null),
    /** The open tag dialog's item, or null. */
    tagDialog: signal<TagDialogData | null>(null),
    /** The open action-confirmation dialog, or null. */
    confirm: signal<ConfirmData | null>(null),
  },
  {
    // The native drag path sends leave before enter when the pointer's
    // target changes: a leave is honoured on the next turn and an enter
    // cancels the pending clear, so that ordering cannot kill the feedback
    // mid-drag.
    dragOverlay: (value, set) => {
      clearTimeout(dragClearTimer);
      if (value) {
        set(true);
        return;
      }
      dragClearTimer = setTimeout(() => set(false), 0);
    },
  },
);

// The manager window's view state: its routing, its QR viewer window and
// the expanded bookmark / tag-edit dialogs it shows.
export const manager = store({
  /** The manager window's page (the widget shows its own page from
   * `widget.page`; the two windows route independently). */
  managerPage: signal<ManagerPage>("clipboard"),
  /** The QR viewer window's content (a signal because `Window.open` focuses
   * the open window without re-rendering its closure; the view reads it
   * reactively, so the QR follows the latest request). */
  qrUrl: signal(""),
  /** The expanded bookmark dialog's entry, or null. */
  expandedBookmark: signal<BookmarkItem | null>(null),
  /** The open tag-edit dialog's tag (the manager's tags page), or null. */
  tagEdit: signal<TagItem | null>(null),
  /** The open tag dialog's item, or null — this window's own. */
  tagDialog: signal<TagDialogData | null>(null),
  /** The open action-confirmation dialog, or null — this window's own. */
  confirm: signal<ConfirmData | null>(null),
});

// The app-wide state: the settings row and the theme mirrors derived from
// it, the lists the database and watchers hold, and the error toasts both
// windows mount.
const settings = signal<SettingsEntry>(defaultSettings());
// Computed, so the theme mirrors follow the row with no effect-to-signal
// writes (a signal written in an effect makes the graph run again from
// inside a run).
const selectedColor = computed(() => settings().color as ColorPreference);
const selectedLighting = computed(() =>
  settings().lighting === "system"
    ? "light"
    : (settings().lighting as LightingPreference),
);
const userLightingPreference = computed(
  () => settings().lighting as LightingPreference,
);

export const shared = store({
  /** The settings row. */
  settings,
  /** The theme's colour preference, from the settings row. */
  selectedColor,
  /** The theme's lighting preference, `system` resolved to light. */
  selectedLighting,
  /** The user's lighting preference, `system` and all. */
  userLightingPreference,
  /** The clipboard history, newest first. */
  entries: signal<ClipboardEvent[]>([]),
  /** Whether the clipboard watcher is running. */
  running: signal(false),
  /** The notes, newest first. */
  notes: signal<NoteItem[]>([]),
  /** The dropped files in managed storage. */
  files: signal<FileEntry[]>([]),
  /** Where managed storage lives. */
  filesPath: signal<string | null>(null),
  /** The tags, newest first. */
  tags: signal<TagItem[]>([]),
  /** Every tag assignment (the widget reads per-item). */
  taggedItems: signal<TaggedItem[]>([]),
  /** The clipboard regex filters, newest first. */
  filters: signal<FilterItem[]>([]),
  /** The bookmarks, newest first. */
  bookmarks: signal<BookmarkItem[]>([]),
  /** The mounted error toasts, oldest first. */
  toasts: signal<ToastData[]>([]),
});

// The root: the two window view states and the app-wide state.
export const app = { widget, manager, shared };

// The window state of the window with this id: the widget's for the main
// window, the manager's for every other (the QR viewer window opens no
// dialog of its own). The two carry the same dialog pair.
export const windowStateOf = (winId: string): WindowDialogs =>
  winId === "main" ? app.widget : app.manager;
