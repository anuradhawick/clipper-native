// The reactive groups: `ui` (routing, overlays, dialogs, toasts), `live`
// (what the database and watchers hold) and `state` (the settings row and the
// theme mirrors). Every window shares them — signals and modules are
// engine-wide, so no window messaging exists.

import { computed, signal } from "nsh";
import type {
  BookmarkEntry,
  ClipperEntry,
  ClipboardFilter,
  ConfirmData,
  FileEntry,
  ManagerPage,
  NoteItem,
  Page,
  Settings,
  TagDialogData,
  TagEntry,
  TaggedItem,
  ToastData,
} from "./types";
import { defaultSettings } from "./types";
import type { ColorPreference, LightingPreference } from "../utils/themes";

// The groups are built on first access, from a component body: the reactive
// runtime only exists while components run, so a signal() made at bundle
// evaluation panics. The proxy keeps the groups' shape (ui.page(),
// live.entries.set(...)) while the first property read creates the real group.
function lazyGroup<T extends object>(make: () => T): T {
  let impl: T | undefined;
  return new Proxy({} as T, {
    get(_target, prop) {
      impl ??= make();
      return Reflect.get(impl, prop);
    },
  });
}

export const ui = lazyGroup(() => ({
  /** The routed page. */
  page: signal<Page>("clipboard"),
  /** The nav-bar search query. */
  search: signal(""),
  /** OS files are being dragged over the window. */
  dragOverlay: signal(false),
  /** The new-note editor's prefill. */
  newNoteEntry: signal(""),
  /** The open action-confirmation dialog, or null. */
  confirm: signal<ConfirmData | null>(null),
  /** The expanded clipboard item dialog's entry, or null. */
  expandedEntry: signal<ClipperEntry | null>(null),
  /** Which window asked for the expanded entry (its window id): the
   * expanded view renders only in that window, so expanding a row in one
   * window never pops the view in the other. */
  expandedEntrySource: signal<string | null>(null),
  /** The expanded note dialog's note, or null. */
  expandedNote: signal<NoteItem | null>(null),
  /** Which window asked for the expanded note (its window id), as
   * `expandedEntrySource`. */
  expandedNoteSource: signal<string | null>(null),
  /** The open tag dialog's item, or null. */
  tagDialog: signal<TagDialogData | null>(null),
  /** The mounted error toasts, oldest first. */
  toasts: signal<ToastData[]>([]),
  /** The manager window's page (the widget shows its own page from
   * `page`; the two windows route independently). */
  managerPage: signal<ManagerPage>("clipboard"),
  /** The QR viewer window's content (a signal because `Window.open` focuses
   * the open window without re-rendering its closure; the view reads it
   * reactively, so the QR follows the latest request). */
  qrUrl: signal(""),
  /** The expanded bookmark dialog's entry, or null. */
  expandedBookmark: signal<BookmarkEntry | null>(null),
  /** The open tag-edit dialog's tag (the manager's tags page), or null. */
  tagEdit: signal<TagEntry | null>(null),
}));

export const live = lazyGroup(() => ({
  /** The clipboard history, newest first. */
  entries: signal<ClipperEntry[]>([]),
  /** Whether the clipboard watcher is running. */
  running: signal(false),
  /** The notes, newest first. */
  notes: signal<NoteItem[]>([]),
  /** The dropped files in managed storage. */
  files: signal<FileEntry[]>([]),
  /** Where managed storage lives. */
  filesPath: signal<string | null>(null),
  /** The tags, newest first. */
  tags: signal<TagEntry[]>([]),
  /** Every tag assignment (the widget reads per-item). */
  taggedItems: signal<TaggedItem[]>([]),
  /** Bumped when assignments change (components refetch off it). */
  tagItemsVersion: signal(0),
  /** The clipboard regex filters, newest first. */
  filters: signal<ClipboardFilter[]>([]),
  /** The bookmarks, newest first. */
  bookmarks: signal<BookmarkEntry[]>([]),
}));

// The settings row and the theme mirrors derived from it: computed, so they
// follow the row with no effect-to-signal writes (a signal written in an
// effect makes the graph run again from inside a run).
export const state = lazyGroup(() => {
  const settingsSignal = signal<Settings>(defaultSettings());
  return {
    settings: settingsSignal,
    selectedColor: computed<ColorPreference>(() => settingsSignal().color),
    selectedLighting: computed<LightingPreference>(() =>
      settingsSignal().lighting === "system"
        ? "light"
        : settingsSignal().lighting,
    ),
    userLightingPreference: computed<LightingPreference>(
      () => settingsSignal().lighting,
    ),
  };
});