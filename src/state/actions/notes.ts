// The notes: the CRUD over the notes table.

import { Notes } from "clipper-native";
import type { NoteItem } from "clipper-native";
import { app } from "../signals";

export const noteActions = {
  async readNotes(): Promise<void> {
    app.shared.notes = Notes.readEntries();
  },

  async createNote(entry: string): Promise<void> {
    // Whitespace-only notes are not saved.
    if (entry.trim().length === 0) {
      return;
    }
    const savedItem = Notes.createEntry(crypto.randomUUID(), entry);
    app.shared.notes = [savedItem, ...app.shared.notes];
  },

  copyNote(id: string): void {
    Notes.clipboardAddEntry(id);
  },

  deleteNote(id: string): void {
    Notes.deleteOne(id);
    app.shared.notes = app.shared.notes.filter((item) => item.id !== id);
  },

  deleteAllNotes(): void {
    Notes.deleteAll();
    app.shared.notes = [];
  },

  async updateNote(id: string, entry: string): Promise<void> {
    // A whitespace-only note is deleted; the rest is stored untrimmed.
    if (entry.trim().length === 0) {
      noteActions.deleteNote(id);
      return;
    }
    const savedItem = Notes.updateEntry(id, entry);
    app.shared.notes = app.shared.notes.map((note) =>
      note.id !== id ? note : savedItem,
    );
  },
};
