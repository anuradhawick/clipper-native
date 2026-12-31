// The clipboard regex filters. Mutations go to Rust and the mirror updates
// from the `filters_updated` event — no local patches here.

import { Filters } from "clipper-native";
import type { FilterItem } from "clipper-native";
import { app } from "../signals";

/** Trims and validates a filter regex; throws on empty or invalid. */
const normalizeRegex = (filterRegex: string): string => {
  const normalizedRegex = filterRegex.trim();

  if (normalizedRegex.length === 0) {
    throw new Error("Regex cannot be empty.");
  }

  try {
    new RegExp(normalizedRegex);
  } catch {
    throw new Error("Enter a valid regular expression.");
  }

  return normalizedRegex;
};

export const filterActions = {
  readClipboardFilters(): void {
    app.shared.filters = Filters.readEntries();
  },

  createClipboardFilter(filterRegex: string): FilterItem {
    return Filters.createEntry(
      crypto.randomUUID(),
      normalizeRegex(filterRegex),
    );
  },

  updateClipboardFilter(id: string, filterRegex: string): void {
    Filters.updateEntry(id, normalizeRegex(filterRegex));
  },

  deleteClipboardFilter(id: string): void {
    Filters.deleteOne(id);
  },

  clearClipboardFilters(): void {
    Filters.deleteAll();
  },
};
