// The bookmarks: the rows, their extraction from the clipboard text and the
// favicon-bearing entries.

import { Bookmarks } from "clipper-native";
import type { BookmarkItem } from "clipper-native";
import { app } from "../signals";

export const bookmarkActions = {
  readBookmarks(): void {
    app.shared.bookmarks = Bookmarks.readEntries();
  },

  async updateBookmark(id: string): Promise<void> {
    // The Rust side refetches its mirror off the bookmarks_updated event.
    await Bookmarks.updateEntry(id);
  },

  deleteBookmark(id: string): void {
    Bookmarks.deleteOne(id);
    app.shared.bookmarks = app.shared.bookmarks.filter(
      (bookmark) => bookmark.id !== id,
    );
  },

  clearBookmarks(): void {
    Bookmarks.deleteAll();
    app.shared.bookmarks = [];
  },

  extractBookmarks(text: string): void {
    Bookmarks.extract(text).catch((error) => {
      console.error("bookmark extraction failed:", error);
    });
  },
};
