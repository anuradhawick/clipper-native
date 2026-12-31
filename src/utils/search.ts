// The search predicates the list pages share: one per kind, each matching
// the query (a case-insensitive substring) against the item's text. The
// tagged-items page composes them behind its tag-text check.

import type { BookmarkEntry, ClipperEntry, NoteItem } from "../state";
import { asPlainText } from "./text";

/** A clipboard entry matches when its text does; an image never matches. */
export const matchesClipperEntry = (
  entry: ClipperEntry,
  query: string,
): boolean => {
  if (!query) {
    return true;
  }
  if (entry.kind !== "Text") {
    return false;
  }
  return asPlainText(entry.entry as Uint8Array)
    .toLowerCase()
    .includes(query.toLowerCase());
};

export const matchesNote = (note: NoteItem, query: string): boolean => {
  if (!query) {
    return true;
  }
  return note.entry.toLowerCase().includes(query.toLowerCase());
};

export const matchesBookmark = (
  bookmark: BookmarkEntry,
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
