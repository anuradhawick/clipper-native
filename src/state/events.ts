// The Rust → JS event wiring: each event updates its mirror in `live` or
// `state`. A write from a listener callback stores the value and schedules no
// re-render; the views read through bindings that do.

import { Clipper, Events } from "clipper-native";
import { app } from "./signals";
import { actions } from "./actions";
import { showError } from "./toasts";
import { applyColorPreference, applyLighting } from "../utils/themes";
import {
  autolaunchEnabled,
  normalizeShortcut,
  syncGlobalShortcut,
} from "./desktop";
import type { BookmarkEntry, ClipperEntry, FileEntry, Settings } from "./types";

// The startup-error dedupe: errors received while the startup reads run are
// collected, and the one-time startup-error read is suppressed if an identical
// one already arrived.
const receivedDuringStartup = new Set<string>();
let readingStartup = true;
let startupErrorKey: string | undefined;
const key = (payload: { code?: string; message?: string }) =>
  JSON.stringify(payload);

/** Applies the theme and refetches the lists at the new history sizes. */
export const applySettings = (settings: Settings): void => {
  applyColorPreference(settings.color);
  applyLighting(settings.lighting);
  void actions.refetchEntries();
  actions.readBookmarks();
};

export function wireEvents(): void {
  Events.on("clipboard_entry_added", (payload: string) => {
    // The bus carries the entry as JSON: text bytes arrive as a number array,
    // the app state holds one canonical shape (a Uint8Array).
    const raw = JSON.parse(payload) as ClipperEntry;
    const entry: ClipperEntry = {
      ...raw,
      entry:
        typeof raw.entry === "string" ? raw.entry : Uint8Array.from(raw.entry),
    };
    app.shared.entries = [entry, ...app.shared.entries].slice(
      0,
      app.shared.settings.clipboardHistorySize,
    );
  });

  Events.on("clipboard_status_changed", (payload: string) => {
    app.shared.running = JSON.parse(payload) as boolean;
  });

  Events.on("clipboard_updated", () => {
    void actions.refetchEntries();
  });

  Events.on("notes_updated", () => {
    void actions.readNotes();
  });

  Events.on("tags_updated", () => {
    actions.readTags();
  });

  Events.on("tag_items_updated", () => {
    app.shared.tagItemsVersion = app.shared.tagItemsVersion + 1;
    actions.readTaggedItems();
  });

  Events.on("bookmarks_updated", () => {
    actions.readBookmarks();
  });

  Events.on("bookmark_entry_added", (payload: string) => {
    // The bus carries the favicon as a JSON number array; the app state holds
    // one canonical shape (a Uint8Array).
    const raw = JSON.parse(payload) as BookmarkEntry;
    const entry: BookmarkEntry = {
      ...raw,
      image: raw.image ? Uint8Array.from(raw.image) : null,
    };
    app.shared.bookmarks = [
      entry,
      ...app.shared.bookmarks.filter((e) => e.id !== entry.id),
    ].slice(0, app.shared.settings.bookmarkHistorySize);
  });

  // The window's drag props announce dropped files; merge them into the grid.
  Events.on("files_added_paths", (payload: string) => {
    const newFiles = JSON.parse(payload) as FileEntry[];
    const existingFilesWithoutNewFiles = app.shared.files.filter(
      (file) => !newFiles.some((newFile) => newFile.file === file.file),
    );
    app.shared.files = [...existingFilesWithoutNewFiles, ...newFiles];
  });

  // Every settings emission applies the theme and refetches the lists at the
  // new history size; the mirror is normalized before it lands.
  Events.on("settings_changed", (payload: string) => {
    const settings = JSON.parse(payload) as Settings;
    const normalized: Settings = {
      ...settings,
      autolaunch: autolaunchEnabled(),
      globalShortcut: normalizeShortcut(settings.globalShortcut ?? null),
    };
    applySettings(normalized);
    syncGlobalShortcut(normalized.globalShortcut ?? null);
    app.shared.settings = normalized;
  });

  Events.on("backend_error", (payload: string) => {
    const error = JSON.parse(payload) as { code?: string; message?: string };
    const errorKey = key(error);
    if (errorKey === startupErrorKey) return;
    if (readingStartup) receivedDuringStartup.add(errorKey);
    showError(error);
  });
}

/** The startup error, read once after the listeners are up. */
export function settleStartupErrors(): void {
  const startupError = Clipper.readStartupError();
  if (startupError) {
    startupErrorKey = key(startupError);
    if (!receivedDuringStartup.has(startupErrorKey)) {
      showError(startupError);
    }
  }
  readingStartup = false;
  receivedDuringStartup.clear();
}
