// The notes: the CRUD over the notes table.

import { Notes } from "clipper-native";
import { live } from "../signals";
import type { NoteItem } from "../types";

export const noteActions = {
  async readNotes(): Promise<void> {
    const notes = JSON.parse(Notes.readEntries()) as NoteItem[];
    live.notes.set(notes);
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
    live.notes.update((notes) => [savedItem, ...notes]);
  },

  copyNote(id: string): void {
    Notes.clipboardAddEntry(id);
  },

  deleteNote(id: string): void {
    Notes.deleteOne(id);
    live.notes.update((notes) => notes.filter((item) => item.id !== id));
  },

  deleteAllNotes(): void {
    Notes.deleteAll();
    live.notes.set([]);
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
    live.notes.update((notes) =>
      notes.map((note) => (note.id !== id ? note : savedItem)),
    );
  },
};