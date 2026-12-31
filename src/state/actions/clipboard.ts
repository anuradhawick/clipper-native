// The clipboard history: the watcher's polls, the entries' reads and the
// watcher control.

import { Clipboard } from "clipper-native";
import type { ClipboardEventJson } from "clipper-native";
import { openPath } from "nsh/desktop";
import { app } from "../signals";

import { bookmarkActions } from "./bookmarks";

export const clipboardActions = {
  async refetchEntries(): Promise<void> {
    const entries = Clipboard.readEntries(
      app.shared.settings.clipboardHistorySize,
    ) as ClipboardEventJson[];
    app.shared.entries = entries;
  },

  copy(id: string): void {
    Clipboard.addEntry(id);
  },

  open(id: string): void {
    // Image entries: Rust writes the temp file and returns its path; opening
    // it needs the entered reactive runtime, so it happens here (the ambient
    // open_path panics inside a module call). Text entries return "" and do
    // nothing.
    const path = Clipboard.openEntry(id);
    if (path) {
      openPath(path).catch((error) => {
        console.error("failed to open the image:", error);
      });
    }
  },

  pause(): void {
    app.shared.running = false;
    Clipboard.pauseWatcher();
  },

  resume(): void {
    app.shared.running = true;
    Clipboard.resumeWatcher();
  },

  /** One watcher poll: captures any clipboard change; the changed text (if
   * any) triggers the bookmark extraction. */
  pollClipboard(): void {
    const text = Clipboard.pollOnce();
    if (text) {
      void bookmarkActions.extractBookmarks(text);
    }
  },

  clear(): void {
    app.shared.entries = [];
    Clipboard.deleteAll();
  },

  delete(id: string): void {
    app.shared.entries = app.shared.entries.filter((e) => e.id != id);
    Clipboard.deleteOne(id);
  },

  readStatus(): void {
    app.shared.running = Clipboard.readStatus();
  },
};
