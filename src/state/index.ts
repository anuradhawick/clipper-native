// The app's state, in one import: the root (app.widget, app.manager,
// app.shared), the actions facade and the startup. Components take their
// window's view state as a prop; the shared data (settings, the lists, the
// toasts) is the `app.shared` singleton.

export * from "./types";
export { app } from "./app";
export type { WindowView } from "./views";
export { actions } from "./actions";
export { initApp } from "./init";
