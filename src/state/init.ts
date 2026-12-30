// The app's startup: the Rust startup (database, settings seed, filters,
// clipboard watcher), the event wiring, the tray, the initial reads and the
// theme application. Runs once, from the App component's body — the reactive
// graph is only entered while components run.

import { Clipper } from "clipper-native";
import { live, state } from "./signals";
import { actions } from "./actions";
import { applySettings, settleStartupErrors, wireEvents } from "./events";
import {
  readAutolaunchFromSystem,
  setupTray,
  syncGlobalShortcut,
} from "./desktop";

let initialized = false;

export function initApp(): void {
  if (initialized) {
    return;
  }
  initialized = true;

  // The Rust startup: open the database (migrations), seed the settings,
  // load the filters, start the watcher.
  Clipper.startup();

  // The watcher's 500 ms poll. A sync module fn runs with no reactive runtime
  // entered, so the owner-scoped set_interval would panic inside it — the
  // scheduling lives on the JS side. Never cleared: the watcher runs for the
  // app's life.
  setInterval(() => actions.pollClipboard(), 500);

  wireEvents();
  setupTray(() => actions.openManagerWindow());

  // The initial reads, then the theme application.
  const settings = actions.readSettings();
  state.settings.set(settings);
  applySettings(settings);
  syncGlobalShortcut(settings.globalShortcut ?? null);
  readAutolaunchFromSystem();
  actions.readClipboardFilters();
  actions.readStatus();
  void actions.readNotes();
  actions.readTags();
  actions.readTaggedItems();
  actions.refetchFiles();
  live.filesPath.set(actions.getFilesPath());

  // The startup error, read once after the listeners are up.
  settleStartupErrors();
}