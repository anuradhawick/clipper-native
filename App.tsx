// The app's entry: the Rust surface is ext/clipper-native (its types are
// checked into .nsh/types/clipper-native.d.ts); the widget page lives in
// src/pages/widget/.
//
// The main window: frameless, floating above
// the other windows on every workspace, out of the taskbar, transparent,
// fixed at 800×400, opening centered on the display — the platform that
// places windows for the app (macOS, X11) honors it; Wayland's compositor
// places the frame itself (usually centered, per the probes in DEVELOPMENT).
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
