// The app's one state, in one import: the root state class (app.widget,
// app.manager, app.shared), the actions facade and the startup. Every window
// shares it — signals and modules are engine-wide, so no window messaging
// exists.

export * from "./types";
export { app, windowStateOf } from "./signals";
export { actions } from "./actions";
export { initApp } from "./init";
