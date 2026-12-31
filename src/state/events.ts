// The Rust → JS event wiring: the one writer of the data mirrors (besides
// the startup reads). Each event updates its own mirror — the payloads cross
// natively, and the subscriptions' stop functions are held for the app's
// life.

import { Clipper, Events } from "clipper-native";
import { app } from "./signals";
import { actions } from "./actions";
import { showError } from "./toasts";
import { applySettings, normalizeSettings } from "./actions/settings";

// The subscriptions: the framework stops a subscription when its stop function
// is collected, so nothing lets these go until the app does.
const stops: (() => void)[] = [];

export function wireEvents(): void {
  // A captured entry: the row already crosses natively, so prepend it
  // instead of refetching.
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
      actions.refetchEntries();
    }),
  );

  stops.push(
    Events.onFiltersUpdated(() => {
      actions.readClipboardFilters();
    }),
  );

  stops.push(
    Events.onNotesUpdated(() => {
      actions.readNotes();
    }),
  );

  stops.push(
    Events.onTagsUpdated(() => {
      actions.readTags();
    }),
  );

  stops.push(
    Events.onTagItemsUpdated(() => {
      actions.readTaggedItems();
    }),
  );

  stops.push(
    Events.onBookmarksUpdated(() => {
      actions.readBookmarks();
    }),
  );

  // A captured or refreshed bookmark: the row already crosses natively;
  // replace any stale row for the same id.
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

  stops.push(
    Events.onFilesUpdated(() => {
      actions.refetchFiles();
    }),
  );

  // Every settings emission: the funnel applies theme, shortcut and mirror.
  stops.push(
    Events.onSettingsChanged((settings) => {
      applySettings(normalizeSettings(settings));
    }),
  );

  stops.push(
    Events.onBackendError((error) => {
      showError(error);
    }),
  );
}

/** The startup error, read once after the listeners are up: a startup
 * failure also emitted backend_error (delivered through the channel), and
 * the toasts' dedupe drops the repeat. */
export function settleStartupErrors(): void {
  const startupError = Clipper.readStartupError();
  if (startupError) {
    showError(startupError);
  }
}
