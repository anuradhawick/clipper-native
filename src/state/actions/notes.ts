// The notes: the CRUD over the notes table.

import { Notes } from "clipper-native";
import {app} from "../signals";
import type { NoteItem } from "../types";

export const noteActions = {
  async readNotes(): Promise<void> {
    const notes = JSON.parse(Notes.readEntries()) as NoteItem[];
    app.shared.notes = notes;
  },

  async createNote(entry: string): Promise<void> {
    // Whitespace-only notes are not saved.
    if (entry.trim().length === 0) {
      return;
    }
    const item: NoteItem = { id: crypto.randomUUID(), entry };
    const savedItem = JSON.parse(
      Notes.createEntry(item.id, entry),
    ) as NoteItem;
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
    const savedItem = JSON.parse(
      Notes.updateEntry(id, entry),
    ) as NoteItem;
    app.shared.notes = app.shared.notes.map((note) => (note.id !== id ? note : savedItem));
  },
};