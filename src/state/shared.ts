// The app-wide state: the settings row and its theme derivations, the lists
// the database and the watchers hold, and the error toasts both windows
// mount. The same class-as-getters-and-setters shape as `WindowView`: a read
// of a property inside a component body tracks its signal, a write schedules
// the re-render.
//
// The list mirrors are written only by `events.ts` (and the startup reads in
// `init.ts`) — Rust is the source of truth for data; this is its mirror.

import { signal } from "nsh";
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
import { ToastData, defaultSettings } from "./types";
import { ColorPreference, LightingPreference } from "../utils/themes";

export class SharedState {
  #settings = signal<SettingsEntry>(defaultSettings());
  #entries = signal<ClipboardEvent[]>([]);
  #running = signal(false);
  #notes = signal<NoteItem[]>([]);
  #files = signal<FileEntry[]>([]);
  #filesPath = signal<string | null>(null);
  #tags = signal<TagItem[]>([]);
  #taggedItems = signal<TaggedItem[]>([]);
  #filters = signal<FilterItem[]>([]);
  #bookmarks = signal<BookmarkItem[]>([]);
  #toasts = signal<ToastData[]>([]);

  /** The settings row. */
  get settings(): SettingsEntry {
    return this.#settings();
  }
  set settings(settings: SettingsEntry) {
    this.#settings.set(settings);
  }

  /** The theme's colour preference, from the settings row. */
  get selectedColor(): ColorPreference {
    return this.#settings().color as ColorPreference;
  }

  /** The theme's lighting preference, `system` resolved to light: the
   * app's own tables are keyed light/dark only, while the framework's
   * reactive `colorScheme()` carries the system's real one. */
  get selectedLighting(): LightingPreference {
    return this.#settings().lighting === "system"
      ? "light"
      : (this.#settings().lighting as LightingPreference);
  }

  /** The user's lighting preference, `system` and all. */
  get userLightingPreference(): LightingPreference {
    return this.#settings().lighting as LightingPreference;
  }

  /** The clipboard history, newest first. */
  get entries(): ClipboardEvent[] {
    return this.#entries();
  }
  set entries(entries: ClipboardEvent[]) {
    this.#entries.set(entries);
  }

  /** Whether the clipboard watcher is running. */
  get running(): boolean {
    return this.#running();
  }
  set running(running: boolean) {
    this.#running.set(running);
  }

  /** The notes, newest first. */
  get notes(): NoteItem[] {
    return this.#notes();
  }
  set notes(notes: NoteItem[]) {
    this.#notes.set(notes);
  }

  /** The dropped files in managed storage. */
  get files(): FileEntry[] {
    return this.#files();
  }
  set files(files: FileEntry[]) {
    this.#files.set(files);
  }

  /** Where managed storage lives. */
  get filesPath(): string | null {
    return this.#filesPath();
  }
  set filesPath(filesPath: string | null) {
    this.#filesPath.set(filesPath);
  }

  /** The tags, newest first. */
  get tags(): TagItem[] {
    return this.#tags();
  }
  set tags(tags: TagItem[]) {
    this.#tags.set(tags);
  }

  /** Every tag assignment (the widget reads per-item). */
  get taggedItems(): TaggedItem[] {
    return this.#taggedItems();
  }
  set taggedItems(taggedItems: TaggedItem[]) {
    this.#taggedItems.set(taggedItems);
  }

  /** The clipboard regex filters, newest first. */
  get filters(): FilterItem[] {
    return this.#filters();
  }
  set filters(filters: FilterItem[]) {
    this.#filters.set(filters);
  }

  /** The bookmarks, newest first. */
  get bookmarks(): BookmarkItem[] {
    return this.#bookmarks();
  }
  set bookmarks(bookmarks: BookmarkItem[]) {
    this.#bookmarks.set(bookmarks);
  }

  /** The mounted error toasts, oldest first. */
  get toasts(): ToastData[] {
    return this.#toasts();
  }
  set toasts(toasts: ToastData[]) {
    this.#toasts.set(toasts);
  }
}
