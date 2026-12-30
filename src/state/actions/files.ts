// The dropped files in managed storage.

import { Files } from "clipper-native";
import { live } from "../signals";
import type { FileEntry } from "../types";

export const fileActions = {
  async handleFileDrop(uris: string[]): Promise<void> {
    // The copies run off the engine thread and announce what landed through
    // files_added_paths (wired in the event wiring).
    await Files.handleDrop(uris);
  },

  refetchFiles(): void {
    const files = JSON.parse(Files.getEntries()) as FileEntry[];
    live.files.set(files);
  },

  deleteFile(file: string): void {
    Files.deleteOne(file);
    live.files.update((files) => files.filter((f) => f.file !== file));
  },

  deleteAllFiles(): void {
    Files.deleteStoragePath();
    live.files.update(() => []);
  },

  getFilesPath(): string {
    return Files.getStoragePath();
  },
};