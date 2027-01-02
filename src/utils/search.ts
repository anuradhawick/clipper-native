// The search predicates the list pages share: one per kind, each matching
// the query (a case-insensitive substring) against the item's text. The
// tagged-items page composes them behind its tag-text check.

import { asPlainText } from "./text";
import type {
  BookmarkItem,
  ClipboardEvent,
  FileEntry,
  NoteItem,
} from "clipper-native";

/** A clipboard entry matches when its text does; an image never matches. */
export const matchesClipperEntry = (
  entry: ClipboardEvent,
  query: string,
): boolean => {
  if (!query) {
    return true;
  }
  if (entry.kind !== "text") {
    return false;
  }
  return asPlainText(entry.entry).toLowerCase().includes(query.toLowerCase());
};

export const matchesNote = (note: NoteItem, query: string): boolean => {
  if (!query) {
    return true;
  }
  return note.entry.toLowerCase().includes(query.toLowerCase());
};

export const matchesBookmark = (
  bookmark: BookmarkItem,
  query: string,
): boolean => {
  if (!query) {
    return true;
  }
  const normalizedQuery = query.toLowerCase();
  return (
    bookmark.url.toLowerCase().includes(normalizedQuery) ||
    bookmark.text.toLowerCase().includes(normalizedQuery)
  );
};

export const matchesFile = (file: FileEntry, query: string): boolean => {
  if (!query) {
    return true;
  }
  return file.file.toLowerCase().includes(query.toLowerCase());
};
