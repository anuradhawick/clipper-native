// The dropped files in managed storage. Dropped files land through the
// `files_added_paths` event; deletes are Rust-only.

import { Files } from "clipper-native";
import { app } from "../signals";

export const fileActions = {
  async handleFileDrop(uris: string[]): Promise<void> {
    // The copies run off the engine thread and announce what landed through
    // files_added_paths (wired in the event wiring).
    await Files.handleDrop(uris);
  },

  refetchFiles(): void {
    app.shared.files = Files.getEntries();
  },

  deleteFile(file: string): void {
    Files.deleteOne(file);
  },

  deleteAllFiles(): void {
    Files.deleteStoragePath();
  },

  getFilesPath(): string {
    return Files.getStoragePath();
  },
};
