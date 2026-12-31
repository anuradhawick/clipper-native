// The app's startup: the event wiring, the Rust startup (database, settings
// seed, filters, clipboard watcher), the tray and the initial reads. Runs
// once, from the App component's body — the reactive graph is only entered
// while components run.
//
// A failure degrades, it does not strand the app: every native failure is
// already announced on the channel as a toast, so the startup guards its
// steps and lets the widget open (empty, with the error mounted) instead of
// failing to launch.

import { Clipper } from "clipper-native";
import { app } from "./signals";
import { actions } from "./actions";
import { settleStartupErrors, wireEvents } from "./events";
import { readAutolaunchFromSystem, setupTray } from "./desktop";

let initialized = false;

/** Runs `fn`, logging a failure: the failure is already announced on the
 * channel as a toast, the log is for the developer. Catches a synchronous
 * throw and, when the call settles as a `Promise`, its rejection. */
const step = (label: string, fn: () => unknown): void => {
  let result: unknown;
  try {
    result = fn();
  } catch (error) {
    console.error(`init: ${label} failed:`, error);
    return;
  }
  if (result instanceof Promise) {
    result.catch((error: unknown) => {
      console.error(`init: ${label} failed:`, error);
    });
  }
};

export function initApp(): void {
  if (initialized) {
    return;
  }
  initialized = true;

  // The event channel first: a startup failure is reported on it while the
  // listeners are up.
  wireEvents();

  // The Rust startup: open the database (migrations), seed the settings,
  // load the filters, start the watcher. Its error is saved for the one-time
  // read below and announced on the channel already.
  step("startup", () => Clipper.startup());

  // The watcher's 500 ms poll. A sync module fn runs with no reactive runtime
  // entered, so the owner-scoped set_interval would panic inside it — the
  // scheduling lives on the JS side. Never cleared: the watcher runs for the
  // app's life.
  setInterval(() => actions.pollClipboard(), 500);

  setupTray(() => actions.openManagerWindow());

  // The initial reads, then the startup error read once.
  step("settings", () => actions.readSettings());
  readAutolaunchFromSystem();
  step("filters", () => actions.readClipboardFilters());
  step("watcher status", () => actions.readStatus());
  step("notes", () => actions.readNotes());
  step("tags", () => actions.readTags());
  step("tagged items", () => actions.readTaggedItems());
  step("files", () => actions.refetchFiles());
  step("files path", () => (app.shared.filesPath = actions.getFilesPath()));
  settleStartupErrors();
}
