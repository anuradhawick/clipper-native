// The app's root state: the two windows' view states and the app-wide
// shared state. Every window shares the one `app` — signals and modules are
// engine-wide, so no window messaging exists.
//
// The view states are the same class (each window holds its own instance, so
// the two route and dialog independently); the shared state is one instance
// for the whole app. Components receive their window's view as a prop; the
// root is reached from the state layer and the shells only.

import { WindowView } from "./views";
import { SharedState } from "./shared";

export const app = {
  /** The main (widget) window's view state. */
  widget: new WindowView(),
  /** The manager window's view state (the QR viewer window reads the
   * manager's `qrUrl`). */
  manager: new WindowView(),
  /** The app-wide state: settings, the data mirrors, the toasts. */
  shared: new SharedState(),
};
