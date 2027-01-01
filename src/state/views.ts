// One window's view state, as a class of private signals behind getters and
// setters: a read of a property inside a component body tracks its signal, a
// write schedules the re-render. Both windows (the widget and the manager)
// wear the same class — each holds its own instance, so the two route and
// dialog independently, and no code needs to know which window it is in
// (the old `win.id === "main"` routing is gone).

import { signal } from "nsh";
import type {
  BookmarkItem,
  ClipboardEvent,
  NoteItem,
  TagItem,
} from "clipper-native";
import { ConfirmData, ManagerPage, Page, TagDialogData } from "./types";

export class WindowView {
  #page = signal<Page | ManagerPage>("clipboard");
  #search = signal("");
  #dragOverlay = signal(false);
  #newNoteEntry = signal("");
  #expandedEntry = signal<ClipboardEvent | null>(null);
  #expandedNote = signal<NoteItem | null>(null);
  #expandedBookmark = signal<BookmarkItem | null>(null);
  #tagEdit = signal<TagItem | null>(null);
  #tagDialog = signal<TagDialogData | null>(null);
  #confirm = signal<ConfirmData | null>(null);
  #qrUrl = signal("");
  // The native drag path sends leave before enter when the pointer's target
  // changes: a leave is honoured on the next turn and an enter cancels the
  // pending clear, so that ordering cannot kill the feedback mid-drag.
  #dragTimer: ReturnType<typeof setTimeout> | undefined;

  /** The routed page. The widget and the manager route independently; each
   * shell renders only its own pages. */
  get page(): Page | ManagerPage {
    return this.#page();
  }
  set page(page: Page | ManagerPage) {
    this.#page.set(page);
  }

  /** The nav-bar search query. */
  get search(): string {
    return this.#search();
  }
  set search(search: string) {
    this.#search.set(search);
  }

  /** OS files are being dragged over the window. */
  get dragOverlay(): boolean {
    return this.#dragOverlay();
  }
  set dragOverlay(value: boolean) {
    clearTimeout(this.#dragTimer);
    if (value) {
      this.#dragOverlay.set(true);
      return;
    }
    this.#dragTimer = setTimeout(() => this.#dragOverlay.set(false), 0);
  }

  /** The new-note editor's prefill. */
  get newNoteEntry(): string {
    return this.#newNoteEntry();
  }
  set newNoteEntry(value: string) {
    this.#newNoteEntry.set(value);
  }

  /** The expanded clipboard item dialog's entry, or null. */
  get expandedEntry(): ClipboardEvent | null {
    return this.#expandedEntry();
  }
  set expandedEntry(value: ClipboardEvent | null) {
    this.#expandedEntry.set(value);
  }

  /** The expanded note dialog's note, or null. */
  get expandedNote(): NoteItem | null {
    return this.#expandedNote();
  }
  set expandedNote(value: NoteItem | null) {
    this.#expandedNote.set(value);
  }

  /** The expanded bookmark dialog (the manager), or null. */
  get expandedBookmark(): BookmarkItem | null {
    return this.#expandedBookmark();
  }
  set expandedBookmark(value: BookmarkItem | null) {
    this.#expandedBookmark.set(value);
  }

  /** The open tag-edit dialog's tag (the manager's tags page), or null. */
  get tagEdit(): TagItem | null {
    return this.#tagEdit();
  }
  set tagEdit(value: TagItem | null) {
    this.#tagEdit.set(value);
  }

  /** The open tag dialog's item, or null — this window's own. */
  get tagDialog(): TagDialogData | null {
    return this.#tagDialog();
  }
  set tagDialog(value: TagDialogData | null) {
    this.#tagDialog.set(value);
  }

  /** The open action-confirmation dialog, or null — this window's own. */
  get confirm(): ConfirmData | null {
    return this.#confirm();
  }
  set confirm(value: ConfirmData | null) {
    this.#confirm.set(value);
  }

  /** The QR viewer's requested URL (the manager's; the QR window reads it). */
  get qrUrl(): string {
    return this.#qrUrl();
  }
  set qrUrl(value: string) {
    this.#qrUrl.set(value);
  }
}
