// The dropped files in managed storage.

import { Files } from "clipper-native";
import { app } from "../signals";

export const fileActions = {
  async handleFileDrop(uris: string[]): Promise<void> {
    // The copies run off the engine thread and announce what landed through
    // files_added_paths (wired in the event wiring).
    await Files.handleDrop(uris);
  },

  refetchFiles(): void {
    // The rows cross the boundary natively now; the module returns
    // FileEntry[].
    app.shared.files = Files.getEntries();
  },

  deleteFile(file: string): void {
    Files.deleteOne(file);
    app.shared.files = app.shared.files.filter((f) => f.file !== file);
  },

  deleteAllFiles(): void {
    Files.deleteStoragePath();
    app.shared.files = [];
  },

  getFilesPath(): string {
    return Files.getStoragePath();
  },
};
