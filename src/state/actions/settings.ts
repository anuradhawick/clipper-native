// The settings row and the database file.
//
// The one settings funnel: `normalize` fills in what the row does not carry
// (the system's autolaunch, the shortcut spelling), `apply` does everything a
// settings change needs (theme, global shortcut, the mirror — idempotent).
// The event handler, the startup read and the settings page all go through
// it, so the normalization and application live in one place.

import { Db, Settings as SettingsModule } from "clipper-native";
import type { SettingsEntry } from "clipper-native";
import { app } from "../signals";
import {
  autolaunchEnabled,
  normalizeShortcut,
  setAutolaunch,
  syncGlobalShortcut,
} from "../desktop";
import {
  applyColorPreference,
  applyLighting,
  type ColorPreference,
  type LightingPreference,
} from "../../utils/themes";
import { bookmarkActions } from "./bookmarks";
import { clipboardActions } from "./clipboard";

/** The row's value with the system-owned fields filled in. */
export const normalizeSettings = (settings: SettingsEntry): SettingsEntry => ({
  ...settings,
  // The autolaunch field is a placeholder in the row (the system owns it).
  autolaunch: autolaunchEnabled(),
  globalShortcut: normalizeShortcut(settings.globalShortcut ?? null),
});

/** Applies a normalized row: the theme, the global shortcut, the mirror.
 * Idempotent, so the event's row can re-apply over the local one. */
export const applySettings = (settings: SettingsEntry): void => {
  applyColorPreference(settings.color as ColorPreference);
  applyLighting(settings.lighting as LightingPreference);
  syncGlobalShortcut(settings.globalShortcut ?? null);
  app.shared.settings = settings;
  // The history sizes bound the lists' reads: refetch at the new sizes.
  clipboardActions.refetchEntries();
  bookmarkActions.readBookmarks();
};

export const settingsActions = {
  updateSettings(settings: SettingsEntry): void {
    // The autolaunch toggle goes to the system; the row write emits
    // settings_changed, which re-applies (idempotently).
    setAutolaunch(settings.autolaunch);
    applySettings(settings);
    SettingsModule.update(settings);
  },

  readSettings(): SettingsEntry {
    const settings = normalizeSettings(SettingsModule.read());
    applySettings(settings);
    return settings;
  },

  deleteDB(): void {
    // Deletes the database file and quits the app.
    Db.deleteDbfile();
  },

  getDBPath(): string {
    return Db.getDbfilePath();
  },
};
