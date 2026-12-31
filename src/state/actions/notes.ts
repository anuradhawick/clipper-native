// The notes: the CRUD over the notes table. Mutations go to Rust and the
// mirror updates from the `notes_updated` event — no local patches here.

import { Notes } from "clipper-native";
import { app } from "../signals";

export const noteActions = {
  readNotes(): void {
    app.shared.notes = Notes.readEntries();
  },

  createNote(entry: string): void {
    // Whitespace-only notes are not saved.
    if (entry.trim().length === 0) {
      return;
    }
    Notes.createEntry(crypto.randomUUID(), entry);
  },

  copyNote(id: string): void {
    Notes.clipboardAddEntry(id);
  },

  deleteNote(id: string): void {
    Notes.deleteOne(id);
  },

  deleteAllNotes(): void {
    Notes.deleteAll();
  },

  updateNote(id: string, entry: string): void {
    // A whitespace-only note is deleted; the rest is stored untrimmed.
    if (entry.trim().length === 0) {
      noteActions.deleteNote(id);
      return;
    }
    Notes.updateEntry(id, entry);
  },
};
