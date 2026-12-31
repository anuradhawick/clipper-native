// The app-facing data shapes: rows cross the Rust boundary natively on the
// module path (the generated `clipper-native` declarations are the contract)
// and as JSON strings on the event bus; the page unions and the tag palette.

import type { ColorPreference, LightingPreference } from "../utils/themes";

export type ClipperEntryKind = "Text" | "Image";

export interface ClipperEntry {
  id: string;
  /** Text entries: their bytes; image entries: the PNG as a base64 string. */
  entry: Uint8Array | string;
  kind: ClipperEntryKind;
  timestamp: string;
}

export interface NoteItem {
  id: string;
  entry: string;
  created_time?: string;
  updated_time?: string;
}

export interface TagEntry {
  id: string;
  tag: string;
  /** The color name. */
  kind: string;
  timestamp: string;
}

export type TaggedItemKind = "clipboard" | "bookmark" | "note";

export interface TaggedItem {
  id: string;
  tag_id: string;
  item_kind: TaggedItemKind;
  item_id: string;
  timestamp: string;
}

/** A bookmark row; `image` is the favicon's bytes. */
export interface BookmarkEntry {
  id: string;
  url: string;
  text: string;
  image: Uint8Array | null;
  timestamp: string;
}

/** The manager window's page. */
export type ManagerPage =
  "clipboard" | "notes" | "notes-new" | "bookmarks" | "tagged-items" | "tags";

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

export interface ClipboardFilter {
  id: string;
  filter_regex: string;
  created_date?: string;
}

export interface Settings {
  color: ColorPreference;
  lighting: LightingPreference;
  clipboardHistorySize: number;
  bookmarkHistorySize: number;
  autolaunch: boolean;
  globalShortcut: string | null;
}

export type FileType = "Directory" | "File";

export interface FileEntry {
  file: string;
  clipperPath: string;
  fileType: FileType;
}

/** The widget window's page. */
export type Page = "clipboard" | "notes" | "notes-new" | "files" | "settings";

export interface ConfirmData {
  title: string;
  message: string;
  onConfirm: () => void;
}

export interface TagDialogData {
  itemKind: TaggedItemKind;
  itemId: string;
}

export interface ToastData {
  id: string;
  title: string;
  message: string;
}

/** The settings row's value before the backend's first read. */
export const defaultSettings = (): Settings => ({
  color: "default",
  lighting: "system",
  clipboardHistorySize: 100,
  bookmarkHistorySize: 100,
  autolaunch: false,
  globalShortcut: null,
});
