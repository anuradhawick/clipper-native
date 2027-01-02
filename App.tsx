// The app's entry: the Rust surface is ext/clipper-native (its types are
// checked into .nsh/types/clipper-native.d.ts); the widget page lives in
// src/pages/widget/.
//
// The main window: the popup kind — the non-activating one, and the only
// kind macOS lets float over every space, other apps' full screen ones
// included (the nsh-desktop docs: a "normal" window stays on the desktop's
// spaces) — so the widget is there on whichever workspace it is summoned
// from. Frameless, floating above the other windows, out of the taskbar,
// transparent, fixed at 800×400, opening centered on the display — the
// platform that places windows for the app (macOS, X11) honors it;
// Wayland's compositor places the frame itself (usually centered, per the
// probes in DEVELOPMENT). The popup kind would close on Escape and on
// losing the focus; the widget is a persistent panel toggled from the tray
// and the shortcut, so both closings are turned off.
import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { initApp } from "./src/state";
import { Widget } from "./src/pages/widget/shell";

// The app's startup: the database,
// the settings seed, the filters, the watcher, the event wiring. It runs in
// the App component's body, not at module level: the reactive graph is only
// entered while components run (signal() at bundle evaluation panics), and
// the startup's effect belongs to the component that makes it.

function App() {
  initApp();
  return (
    <Window
      id="main"
      title="Clipper"
      kind="popup"
      closeOnEscape={false}
      closeOnBlur={false}
      frame="none"
      level="floating"
      workspaces="all"
      taskbar={false}
      transparent
      shadow={false}
      resizable={false}
      minSize={{ width: 800, height: 400 }}
      maxSize={{ width: 800, height: 400 }}
      defaultSize={{ width: 800, height: 400 }}
      defaultPosition="center"
    >
      <Widget />
    </Window>
  );
}

mount(() => <App />);
