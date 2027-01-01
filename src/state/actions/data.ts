// The app's data actions: the clipboard history, the notes, the bookmarks,
// the tags and their item assignments, the dropped files and the clipboard
// regex filters — every domain's thin RPC surface in one module.
//
// The rule for all of them: Rust is the source of truth for the data. Every
// mutation goes to Rust and the mirror updates from the events the mutations
// announce — no local patches here.

import {
  Bookmarks,
  Clipboard,
  Files,
  Filters,
  Notes,
  Tags,
} from "clipper-native";
import type { FilterItem, TagItem } from "clipper-native";
import { openPath } from "nsh/desktop";
import { app } from "../app";

/** Trims and validates a filter regex; throws on empty or invalid. */
const normalizeRegex = (filterRegex: string): string => {
  const normalizedRegex = filterRegex.trim();

  if (normalizedRegex.length === 0) {
    throw new Error("Regex cannot be empty.");
  }

  try {
    new RegExp(normalizedRegex);
  } catch {
    throw new Error("Enter a valid regular expression.");
  }

  return normalizedRegex;
};

export const dataActions = {
  // ---- the clipboard history -----------------------------------------

  refetchEntries(): void {
    app.shared.entries = Clipboard.readEntries(
      app.shared.settings.clipboardHistorySize,
    );
  },

  copy(id: string): void {
    Clipboard.addEntry(id);
  },

  open(id: string): void {
    // Image entries: Rust writes the temp file and returns its path; opening
    // it needs the entered reactive runtime, so it happens here (the ambient
    // open_path panics inside a module call). Text entries return "" and do
    // nothing.
    const path = Clipboard.openEntry(id);
    if (path) {
      openPath(path).catch((error) => {
        console.error("failed to open the image:", error);
      });
    }
  },

  pause(): void {
    Clipboard.pauseWatcher();
  },

  resume(): void {
    Clipboard.resumeWatcher();
  },

  /** One watcher poll: captures any clipboard change; the changed text (if
   * any) triggers the bookmark extraction. */
  pollClipboard(): void {
    const text = Clipboard.pollOnce();
    if (text) {
      void dataActions.extractBookmarks(text);
    }
  },

  clear(): void {
    Clipboard.deleteAll();
  },

  delete(id: string): void {
    Clipboard.deleteOne(id);
  },

  readStatus(): void {
    app.shared.running = Clipboard.readStatus();
  },

  // ---- the notes ------------------------------------------------------

  readNotes(): void {
    app.shared.notes = Notes.readEntries();
  },

  createNote(entry: string): void {
    // Whitespace-only notes are not saved.
    if (entry.trim().length === 0) {
      return;
    }
    Notes.createEntry(crypto.randomUUID(), entry);
  },

  copyNote(id: string): void {
    Notes.clipboardAddEntry(id);
  },

  deleteNote(id: string): void {
    Notes.deleteOne(id);
  },

  deleteAllNotes(): void {
    Notes.deleteAll();
  },

  updateNote(id: string, entry: string): void {
    // A whitespace-only note is deleted; the rest is stored untrimmed.
    if (entry.trim().length === 0) {
      dataActions.deleteNote(id);
      return;
    }
    Notes.updateEntry(id, entry);
  },

  // ---- the bookmarks ---------------------------------------------------

  readBookmarks(): void {
    app.shared.bookmarks = Bookmarks.readEntries();
  },

  async updateBookmark(id: string): Promise<void> {
    // The Rust side refetches its mirror off the bookmarks_updated event.
    await Bookmarks.updateEntry(id);
  },

  deleteBookmark(id: string): void {
    Bookmarks.deleteOne(id);
  },

  clearBookmarks(): void {
    Bookmarks.deleteAll();
  },

  extractBookmarks(text: string): void {
    Bookmarks.extract(text).catch((error) => {
      console.error("bookmark extraction failed:", error);
    });
  },

  // ---- the tags and their item assignments --------------------------------

  readTags(): void {
    app.shared.tags = Tags.readEntries();
  },

  readTaggedItems(): void {
    app.shared.taggedItems = Tags.readItems();
  },

  createTag(tag: string, kind = "slate"): TagItem | undefined {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return undefined;
    }
    return Tags.createEntry(crypto.randomUUID(), trimmedTag, kind);
  },

  updateTag(id: string, tag: string, kind: string): void {
    const trimmedTag = tag.trim();
    if (!trimmedTag) {
      return;
    }
    Tags.updateEntry(id, trimmedTag, kind);
  },

  deleteTag(id: string): void {
    Tags.deleteOne(id);
  },

  setItemTags(itemKind: string, itemId: string, tagIds: string[]): void {
    Tags.setItemTags(itemKind, itemId, tagIds);
  },

  // ---- the dropped files --------------------------------------------------

  async handleFileDrop(uris: string[]): Promise<void> {
    // The copies run off the engine thread and announce what landed through
    // files_added_paths (wired in the event wiring).
    await Files.handleDrop(uris);
  },

  refetchFiles(): void {
    app.shared.files = Files.getEntries();
  },

  deleteFile(file: string): void {
    Files.deleteOne(file);
  },

  deleteAllFiles(): void {
    Files.deleteStoragePath();
  },

  getFilesPath(): string {
    return Files.getStoragePath();
  },

  // ---- the clipboard regex filters ------------------------------------------

  readClipboardFilters(): void {
    app.shared.filters = Filters.readEntries();
  },

  createClipboardFilter(filterRegex: string): FilterItem {
    return Filters.createEntry(
      crypto.randomUUID(),
      normalizeRegex(filterRegex),
    );
  },

  updateClipboardFilter(id: string, filterRegex: string): void {
    Filters.updateEntry(id, normalizeRegex(filterRegex));
  },

  deleteClipboardFilter(id: string): void {
    Filters.deleteOne(id);
  },

  clearClipboardFilters(): void {
    Filters.deleteAll();
  },
};
