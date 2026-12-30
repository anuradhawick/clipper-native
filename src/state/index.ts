// The app's one state, in one import: the reactive groups (ui, live, state),
// the actions facade and the startup. Every window shares it — signals and
// modules are engine-wide, so no window messaging exists.

export * from "./types";
export { ui, live, state } from "./signals";
export { actions } from "./actions";
export { initApp } from "./init";