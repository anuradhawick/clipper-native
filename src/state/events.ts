// The Rust → JS event wiring: each event updates its mirror in `live` or
// `state`. A write from a listener callback stores the value and schedules no
// re-render; the views read through bindings that do.
//
// The bus is typed end to end: the listeners receive the native payloads (the
// generated `clipper-native` declarations are the contract), and each
// subscription's stop function is held for the app's life.

import { Clipper, Events } from "clipper-native";
import type {
  ClipboardEventJson,
  FileEntry,
  SettingsEntry,
} from "clipper-native";
import { app } from "./signals";
import { actions } from "./actions";
import { showError } from "./toasts";
import {
  applyColorPreference,
  applyLighting,
  type ColorPreference,
  type LightingPreference,
} from "../utils/themes";
import {
  autolaunchEnabled,
  normalizeShortcut,
  syncGlobalShortcut,
} from "./desktop";

// The startup-error dedupe: errors received while the startup reads run are
// collected, and the one-time startup-error read is suppressed if an identical
// one already arrived.
const receivedDuringStartup = new Set<string>();
let readingStartup = true;
let startupErrorKey: string | undefined;
const key = (payload: { code?: string; message?: string }) =>
  JSON.stringify(payload);

// The subscriptions: the framework stops a subscription when its stop function
// is collected, so nothing lets these go until the app does.
const stops: (() => void)[] = [];

/** Applies the theme and refetches the lists at the new history sizes. */
export const applySettings = (settings: SettingsEntry): void => {
  applyColorPreference(settings.color as ColorPreference);
  applyLighting(settings.lighting as LightingPreference);
  void actions.refetchEntries();
  actions.readBookmarks();
};

export function wireEvents(): void {
  stops.push(
    Events.onClipboardEntryAdded((entry) => {
      app.shared.entries = [entry, ...app.shared.entries].slice(
        0,
        app.shared.settings.clipboardHistorySize,
      );
    }),
  );

  stops.push(
    Events.onClipboardStatusChanged((running) => {
      app.shared.running = running;
    }),
  );

  stops.push(
    Events.onClipboardUpdated(() => {
      void actions.refetchEntries();
    }),
  );

  stops.push(
    Events.onNotesUpdated(() => {
      void actions.readNotes();
    }),
  );

  stops.push(
    Events.onTagsUpdated(() => {
      actions.readTags();
    }),
  );

  stops.push(
    Events.onTagItemsUpdated(() => {
      app.shared.tagItemsVersion = app.shared.tagItemsVersion + 1;
      actions.readTaggedItems();
    }),
  );

  stops.push(
    Events.onBookmarksUpdated(() => {
      actions.readBookmarks();
    }),
  );

  stops.push(
    Events.onBookmarkEntryAdded((entry) => {
      app.shared.bookmarks = [
        entry,
        ...app.shared.bookmarks.filter((e) => e.id !== entry.id),
      ].slice(0, app.shared.settings.bookmarkHistorySize);
    }),
  );

  // The window's drag props announce dropped files; merge them into the grid.
  stops.push(
    Events.onFilesAddedPaths((files) => {
      const existingFilesWithoutNewFiles = app.shared.files.filter(
        (file) => !files.some((newFile) => newFile.file === file.file),
      );
      app.shared.files = [...existingFilesWithoutNewFiles, ...files];
    }),
  );

  // Every settings emission applies the theme and refetches the lists at the
  // new history size; the mirror is normalized before it lands.
  stops.push(
    Events.onSettingsChanged((settings) => {
      const normalized: SettingsEntry = {
        ...settings,
        autolaunch: autolaunchEnabled(),
        globalShortcut: normalizeShortcut(settings.globalShortcut ?? null),
      };
      applySettings(normalized);
      syncGlobalShortcut(normalized.globalShortcut ?? null);
      app.shared.settings = normalized;
    }),
  );

  stops.push(
    Events.onBackendError((error) => {
      const errorKey = key(error);
      if (errorKey === startupErrorKey) return;
      if (readingStartup) receivedDuringStartup.add(errorKey);
      showError(error);
    }),
  );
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
