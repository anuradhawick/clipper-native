// The settings row and the database file.

import { Db, Settings as SettingsModule } from "clipper-native";
import type { Settings } from "../types";
import {
  autolaunchEnabled,
  normalizeShortcut,
  setAutolaunch,
} from "../desktop";

export const settingsActions = {
  updateSettings(settings: Settings): void {
    // The autolaunch toggle goes to the system; the mirror patch happens
    // there, before the row is written. The row write emits settings_changed,
    // which updates the mirror.
    setAutolaunch(settings.autolaunch);
    SettingsModule.update(JSON.stringify(settings));
  },

  readSettings(): Settings {
    // The row's autolaunch field is a placeholder (the system owns the real
    // state); the mirror carries it. The shortcut spelling is normalized.
    const settings = JSON.parse(SettingsModule.read()) as Settings;
    return {
      ...settings,
      autolaunch: autolaunchEnabled(),
      globalShortcut: normalizeShortcut(settings.globalShortcut ?? null),
    };
  },

  deleteDB(): void {
    // Deletes the database file and quits the app.
    Db.deleteDbfile();
  },

  getDBPath(): string {
    return Db.getDbfilePath();
  },
};
