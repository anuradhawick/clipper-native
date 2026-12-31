// The clipboard regex filters.

import { Filters } from "clipper-native";
import { app } from "../signals";
import type { ClipboardFilter } from "../types";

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

  createClipboardFilter(filterRegex: string): ClipboardFilter {
    const normalizedRegex = normalizeRegex(filterRegex);
    const savedFilter = Filters.createEntry(
      crypto.randomUUID(),
      normalizedRegex,
    );
    app.shared.filters = [savedFilter, ...app.shared.filters];
    return savedFilter;
  },

  updateClipboardFilter(id: string, filterRegex: string): ClipboardFilter {
    const normalizedRegex = normalizeRegex(filterRegex);
    const updatedFilter = Filters.updateEntry(id, normalizedRegex);
    app.shared.filters = app.shared.filters.map((filter) =>
      filter.id === id ? updatedFilter : filter,
    );
    return updatedFilter;
  },

  deleteClipboardFilter(id: string): void {
    Filters.deleteOne(id);
    app.shared.filters = app.shared.filters.filter(
      (filter) => filter.id !== id,
    );
  },

  clearClipboardFilters(): void {
    Filters.deleteAll();
    app.shared.filters = [];
  },
};
