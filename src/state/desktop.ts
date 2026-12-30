// Desktop integration: launch-at-login, the global shortcut, the widget's
// show/hide and the tray. The settings row carries the app's mirror of the
// system state (its autolaunch field is a placeholder; the system owns it).

import { openUrl } from "nsh";
import { Window, Application, GlobalShortcut, Tray } from "nsh/desktop";
import trayIcon from "../../assets/icon.png";
import { showError } from "./toasts";
import { state } from "./signals";

/** Maps alternative key spellings (KeyC, arrow names, digit prefixes) onto
 * nsh's shortcut spelling ("ctrl+alt+c"). Unknown parts pass through — the
 * registration rejects them and the toast surfaces it. Idempotent. */
export const normalizeShortcut = (shortcut: string | null): string | null => {
  if (!shortcut) {
    return shortcut;
  }
  const named: Record<string, string> = {
    space: "space",
    enter: "enter",
    escape: "escape",
    esc: "escape",
    tab: "tab",
    backspace: "backspace",
    delete: "delete",
    insert: "insert",
    home: "home",
    end: "end",
    pageup: "pageup",
    pagedown: "pagedown",
    arrowleft: "left",
    arrowright: "right",
    arrowup: "up",
    arrowdown: "down",
    plus: "plus",
    minus: "minus",
    slash: "/",
    comma: ",",
    period: ".",
    semicolon: ";",
    quote: "'",
    bracketleft: "[",
    bracketright: "]",
    backslash: "\\",
    backquote: "`",
    equal: "=",
    control: "ctrl",
    ctrl: "ctrl",
    option: "alt",
    opt: "alt",
    alt: "alt",
    shift: "shift",
    super: "cmd",
    cmd: "cmd",
    command: "cmd",
    meta: "cmd",
    win: "cmd",
  };
  return shortcut
    .split("+")
    .map((part) => {
      const lower = part.toLowerCase();
      const key = /^key([a-z0-9])$/.exec(lower);
      if (key) {
        return key[1];
      }
      const digit = /^(?:digit|numpad)(\d)$/.exec(lower);
      if (digit) {
        return digit[1];
      }
      const fn = /^f([0-9]{1,2})$/.exec(lower);
      if (fn) {
        return `f${fn[1]}`;
      }
      return named[lower] ?? part;
    })
    .join("+");
};

let autolaunchKnown = false;
let registeredShortcut: string | null = null;
let widgetVisible = true;

/** The system's launch-at-login state, mirrored into the settings row. */
export const autolaunchEnabled = (): boolean => autolaunchKnown;

const patchAutolaunch = (value: boolean): void => {
  autolaunchKnown = value;
  state.settings.update((settings) => ({ ...settings, autolaunch: value }));
};

/** Mirrors the system's launch-at-login state; the patch lands before the
 * settings row is written, so the mirror is never stale. */
export const setAutolaunch = (value: boolean): void => {
  if (value === autolaunchKnown) {
    return;
  }
  patchAutolaunch(value);
  Application.setLaunchAtLogin(value).catch((error) => {
    showError({ code: "Autolaunch", message: String(error) });
  });
};

/** Reads the system's launch-at-login state into the mirror at startup. */
export const readAutolaunchFromSystem = (): void => {
  void Application.launchAtLogin()
    .then((enabled) => patchAutolaunch(enabled))
    .catch((error) => console.warn("launch-at-login state unreadable:", error));
};

/** Hides the widget window; the tray's Show/Hide and the global shortcut
 * bring it back, so hiding never strands the app. */
export const hideWidget = (): void => {
  widgetVisible = false;
  Window.get("main")?.hide();
};

export const showWidget = (): void => {
  widgetVisible = true;
  Window.get("main")?.show();
  Window.get("main")?.focus();
};

/** The global shortcut's press and the tray's left click: the widget's
 * show/hide toggle. */
export const toggleWidget = (): void => {
  if (widgetVisible) {
    hideWidget();
  } else {
    showWidget();
  }
};

/** Registers the global shortcut (whose press toggles the widget); a null
 * shortcut unregisters everything. Re-registration on change is unregister-
 * all then register. */
export const syncGlobalShortcut = (shortcut: string | null): void => {
  if (shortcut === registeredShortcut) {
    return;
  }
  registeredShortcut = shortcut;
  if (!shortcut) {
    GlobalShortcut.unregisterAll();
    return;
  }
  void GlobalShortcut.register(shortcut, toggleWidget).then((taken) => {
    if (!taken) {
      console.warn(`global shortcut "${shortcut}" was not taken`);
    }
  });
};

/** The tray: Show/Hide, Manager, About, Quit. On Linux it is a
 * StatusNotifierItem (Plasma, Waybar and most panels; GNOME needs the
 * AppIndicator extension), so the icon may not show there without it. */
export const setupTray = (onManager: () => void): void => {
  Tray.set({
    icon: trayIcon,
    tooltip: "Clipper",
    menu: [
      { label: "Show/Hide", onSelect: toggleWidget },
      { label: "Manager", onSelect: onManager },
      {
        label: "About",
        onSelect: () => void openUrl("https://anuradhawick.com"),
      },
      { label: "Quit", onSelect: () => Application.quit() },
    ],
    onClick: () => toggleWidget(),
  });
};