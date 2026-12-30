// The clipboard history: the watcher's polls, the entries' reads and the
// watcher control.

import { Clipboard } from "clipper-native";
import { openPath } from "nsh/desktop";
import { live, state } from "../signals";
import type { ClipperEntry } from "../types";
import { bookmarkActions } from "./bookmarks";

export const clipboardActions = {
  async refetchEntries(): Promise<void> {
    const entries = JSON.parse(
      Clipboard.readEntries(state.settings().clipboardHistorySize),
    ) as ClipperEntry[];
    live.entries.set(entries);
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
    live.running.set(false);
    Clipboard.pauseWatcher();
  },

  resume(): void {
    live.running.set(true);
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
    live.entries.set([]);
    Clipboard.deleteAll();
  },

  delete(id: string): void {
    live.entries.update((entries) => entries.filter((e) => e.id != id));
    Clipboard.deleteOne(id);
  },

  readStatus(): void {
    live.running.set(Clipboard.readStatus());
  },
};