// The app's state, as classes: one root (`AppState`) encapsulating the two
// window view states and the app-wide state. Each state keeps its signals
// behind `#` private fields and exposes them as getters and setters: a read
// inside a component body tracks the signal, a write through the setter
// schedules the re-render. The root is one module-scope singleton: signal
// creation is not bound to a component or a runtime, so the state exists as
// soon as the module is evaluated.
//
// Every window shares the one state — signals and modules are engine-wide,
// so no window messaging exists.

import { computed, signal } from "nsh";
import type {
  BookmarkItem,
  ClipboardEventJson,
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
} from "./types";
import { defaultSettings } from "./types";
import { ColorPreference, LightingPreference } from "../utils/themes";

// The per-window dialogs both window states carry: the tag dialog and the
// action confirmation. They are this window's own — the dialog shows in the
// window whose row asked for it.
export class WindowDialogs {
  #tagDialog = signal<TagDialogData | null>(null);
  #confirm = signal<ConfirmData | null>(null);

  /** The open tag dialog's item, or null — this window's own: the dialog
   * shows in the window whose row asked for it. */
  get tagDialog(): TagDialogData | null {
    return this.#tagDialog();
  }
  set tagDialog(value: TagDialogData | null) {
    this.#tagDialog.set(value);
  }

  /** The open action-confirmation dialog, or null — this window's own. */
  get confirm(): ConfirmData | null {
    return this.#confirm();
  }
  set confirm(value: ConfirmData | null) {
    this.#confirm.set(value);
  }
}

// The widget window's view state: which page routes, the nav-bar search,
// the drop overlay and the expanded-item dialogs it shows.
export class WidgetState extends WindowDialogs {
  #page = signal<Page>("clipboard");
  #search = signal("");
  #dragOverlay = signal(false);
  #dragClearTimer: number | undefined;
  #newNoteEntry = signal("");
  #expandedEntry = signal<ClipboardEventJson | null>(null);
  #expandedEntrySource = signal<string | null>(null);
  #expandedNote = signal<NoteItem | null>(null);
  #expandedNoteSource = signal<string | null>(null);

  /** The routed page. */
  get page(): Page {
    return this.#page();
  }
  set page(value: Page) {
    this.#page.set(value);
  }

  /** The nav-bar search query. */
  get search(): string {
    return this.#search();
  }
  set search(value: string) {
    this.#search.set(value);
  }

  /** OS files are being dragged over the window. */
  get dragOverlay(): boolean {
    return this.#dragOverlay();
  }
  // The native drag path sends leave before enter when the pointer's target
  // changes: a leave is honoured on the next turn and an enter cancels the
  // pending clear, so that ordering cannot kill the feedback mid-drag.
  set dragOverlay(value: boolean) {
    clearTimeout(this.#dragClearTimer);
    if (value) {
      this.#dragOverlay.set(true);
      return;
    }
    this.#dragClearTimer = setTimeout(() => this.#dragOverlay.set(false), 0);
  }

  /** The new-note editor's prefill. */
  get newNoteEntry(): string {
    return this.#newNoteEntry();
  }
  set newNoteEntry(value: string) {
    this.#newNoteEntry.set(value);
  }

  /** The expanded clipboard item dialog's entry, or null. */
  get expandedEntry(): ClipboardEventJson | null {
    return this.#expandedEntry();
  }
  set expandedEntry(value: ClipboardEventJson | null) {
    this.#expandedEntry.set(value);
  }

  /** Which window asked for the expanded entry (its window id): the
   * expanded view renders only in that window, so expanding a row in one
   * window never pops the view in the other. */
  get expandedEntrySource(): string | null {
    return this.#expandedEntrySource();
  }
  set expandedEntrySource(value: string | null) {
    this.#expandedEntrySource.set(value);
  }

  /** The expanded note dialog's note, or null. */
  get expandedNote(): NoteItem | null {
    return this.#expandedNote();
  }
  set expandedNote(value: NoteItem | null) {
    this.#expandedNote.set(value);
  }

  /** Which window asked for the expanded note (its window id), as
   * `expandedEntrySource`. */
  get expandedNoteSource(): string | null {
    return this.#expandedNoteSource();
  }
  set expandedNoteSource(value: string | null) {
    this.#expandedNoteSource.set(value);
  }
}

// The manager window's view state: its routing, its QR viewer window and
// the expanded bookmark / tag-edit dialogs it shows.
export class ManagerState extends WindowDialogs {
  #managerPage = signal<ManagerPage>("clipboard");
  #qrUrl = signal("");
  #expandedBookmark = signal<BookmarkItem | null>(null);
  #tagEdit = signal<TagItem | null>(null);

  /** The manager window's page (the widget shows its own page from
   * `WidgetState.page`; the two windows route independently). */
  get managerPage(): ManagerPage {
    return this.#managerPage();
  }
  set managerPage(value: ManagerPage) {
    this.#managerPage.set(value);
  }

  /** The QR viewer window's content (a signal because `Window.open` focuses
   * the open window without re-rendering its closure; the view reads it
   * reactively, so the QR follows the latest request). */
  get qrUrl(): string {
    return this.#qrUrl();
  }
  set qrUrl(value: string) {
    this.#qrUrl.set(value);
  }

  /** The expanded bookmark dialog's entry, or null. */
  get expandedBookmark(): BookmarkItem | null {
    return this.#expandedBookmark();
  }
  set expandedBookmark(value: BookmarkItem | null) {
    this.#expandedBookmark.set(value);
  }

  /** The open tag-edit dialog's tag (the manager's tags page), or null. */
  get tagEdit(): TagItem | null {
    return this.#tagEdit();
  }
  set tagEdit(value: TagItem | null) {
    this.#tagEdit.set(value);
  }
}

// The app-wide state: the settings row and the theme mirrors derived from
// it, the lists the database and watchers hold, and the overlays both
// windows mount (the error toasts).
export class SharedState {
  #settings = signal<SettingsEntry>(defaultSettings());
  // Computed, so the theme mirrors follow the row with no effect-to-signal
  // writes (a signal written in an effect makes the graph run again from
  // inside a run).
  #selectedColor = computed<ColorPreference>(
    () => this.#settings().color as ColorPreference,
  );
  #selectedLighting = computed<LightingPreference>(() =>
    this.#settings().lighting === "system"
      ? "light"
      : (this.#settings().lighting as LightingPreference),
  );
  #userLightingPreference = computed<LightingPreference>(
    () => this.#settings().lighting as LightingPreference,
  );

  #entries = signal<ClipboardEventJson[]>([]);
  #running = signal(false);
  #notes = signal<NoteItem[]>([]);
  #files = signal<FileEntry[]>([]);
  #filesPath = signal<string | null>(null);
  #tags = signal<TagItem[]>([]);
  #taggedItems = signal<TaggedItem[]>([]);
  #tagItemsVersion = signal(0);
  #filters = signal<FilterItem[]>([]);
  #bookmarks = signal<BookmarkItem[]>([]);
  #toasts = signal<ToastData[]>([]);

  /** The settings row. */
  get settings(): SettingsEntry {
    return this.#settings();
  }
  set settings(value: SettingsEntry) {
    this.#settings.set(value);
  }

  /** The theme's colour preference, from the settings row. */
  get selectedColor(): ColorPreference {
    return this.#selectedColor();
  }

  /** The theme's lighting preference, `system` resolved to light. */
  get selectedLighting(): LightingPreference {
    return this.#selectedLighting();
  }

  /** The user's lighting preference, `system` and all. */
  get userLightingPreference(): LightingPreference {
    return this.#userLightingPreference();
  }

  /** The clipboard history, newest first. */
  get entries(): ClipboardEventJson[] {
    return this.#entries();
  }
  set entries(value: ClipboardEventJson[]) {
    this.#entries.set(value);
  }

  /** Whether the clipboard watcher is running. */
  get running(): boolean {
    return this.#running();
  }
  set running(value: boolean) {
    this.#running.set(value);
  }

  /** The notes, newest first. */
  get notes(): NoteItem[] {
    return this.#notes();
  }
  set notes(value: NoteItem[]) {
    this.#notes.set(value);
  }

  /** The dropped files in managed storage. */
  get files(): FileEntry[] {
    return this.#files();
  }
  set files(value: FileEntry[]) {
    this.#files.set(value);
  }

  /** Where managed storage lives. */
  get filesPath(): string | null {
    return this.#filesPath();
  }
  set filesPath(value: string | null) {
    this.#filesPath.set(value);
  }

  /** The tags, newest first. */
  get tags(): TagItem[] {
    return this.#tags();
  }
  set tags(value: TagItem[]) {
    this.#tags.set(value);
  }

  /** Every tag assignment (the widget reads per-item). */
  get taggedItems(): TaggedItem[] {
    return this.#taggedItems();
  }
  set taggedItems(value: TaggedItem[]) {
    this.#taggedItems.set(value);
  }

  /** Bumped when assignments change (components refetch off it). */
  get tagItemsVersion(): number {
    return this.#tagItemsVersion();
  }
  set tagItemsVersion(value: number) {
    this.#tagItemsVersion.set(value);
  }

  /** The clipboard regex filters, newest first. */
  get filters(): FilterItem[] {
    return this.#filters();
  }
  set filters(value: FilterItem[]) {
    this.#filters.set(value);
  }

  /** The bookmarks, newest first. */
  get bookmarks(): BookmarkItem[] {
    return this.#bookmarks();
  }
  set bookmarks(value: BookmarkItem[]) {
    this.#bookmarks.set(value);
  }

  /** The mounted error toasts, oldest first. */
  get toasts(): ToastData[] {
    return this.#toasts();
  }
  set toasts(value: ToastData[]) {
    this.#toasts.set(value);
  }
}

// The root: the two window view states and the app-wide state.
export class AppState {
  #widget = new WidgetState();
  #manager = new ManagerState();
  #shared = new SharedState();

  /** The widget window's view state. */
  get widget(): WidgetState {
    return this.#widget;
  }

  /** The manager window's view state. */
  get manager(): ManagerState {
    return this.#manager;
  }

  /** The app-wide state. */
  get shared(): SharedState {
    return this.#shared;
  }
}

// The root: built eagerly at module evaluation.
export const app: AppState = new AppState();

// The window-state class of the window with this id: the widget's for the
// main window, the manager's for every other (the QR viewer window opens no
// dialog of its own). The two share the dialog pair (`WindowDialogs`).
export const windowStateOf = (winId: string): WindowDialogs =>
  winId === "main" ? app.widget : app.manager;
