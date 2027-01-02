// The app's own types: the page unions, the dialog and toast data, the tag
// palette and the settings default. The row types are not here — Rust
// generates them (`.nsh/types/clipper-native.d.ts`, imported from
// "clipper-native"), so there is one model of each row, not two.

import type { SettingsEntry } from "clipper-native";

/** The manager window's page. */
export type ManagerPage =
  | "clipboard"
  | "notes"
  | "notes-new"
  | "files"
  | "bookmarks"
  | "tagged-items"
  | "tags";

/** The widget window's page. */
export type Page = "clipboard" | "notes" | "notes-new" | "files" | "settings";

export interface ConfirmData {
  title: string;
  message: string;
  onConfirm: () => void;
}

export interface TagDialogData {
  /** `clipboard`, `bookmark` or `note` (the Rust side validates). */
  itemKind: string;
  itemId: string;
}

export interface ToastData {
  id: string;
  title: string;
  message: string;
}

export interface TagColorOption {
  value: string;
  label: string;
}

export const TAG_COLORS: TagColorOption[] = [
  { value: "slate", label: "Slate" },
  { value: "cyan", label: "Cyan" },
  { value: "blue", label: "Blue" },
  { value: "emerald", label: "Emerald" },
  { value: "amber", label: "Amber" },
  { value: "rose", label: "Rose" },
];

/** The settings row's value before the backend's first read. */
export const defaultSettings = (): SettingsEntry => ({
  color: "default",
  lighting: "system",
  clipboardHistorySize: 1000,
  bookmarkHistorySize: 1000,
  autolaunch: false,
  globalShortcut: null,
});
