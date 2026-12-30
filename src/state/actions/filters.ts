// The clipboard regex filters.

import { Filters } from "clipper-native";
import { live } from "../signals";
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
    const filters = JSON.parse(Filters.readEntries()) as ClipboardFilter[];
    live.filters.set(filters);
  },

  createClipboardFilter(filterRegex: string): ClipboardFilter {
    const normalizedRegex = normalizeRegex(filterRegex);
    const savedFilter = JSON.parse(
      Filters.createEntry(crypto.randomUUID(), normalizedRegex),
    ) as ClipboardFilter;
    live.filters.update((filters) => [savedFilter, ...filters]);
    return savedFilter;
  },

  updateClipboardFilter(id: string, filterRegex: string): ClipboardFilter {
    const normalizedRegex = normalizeRegex(filterRegex);
    const updatedFilter = JSON.parse(
      Filters.updateEntry(id, normalizedRegex),
    ) as ClipboardFilter;
    live.filters.update((filters) =>
      filters.map((filter) => (filter.id === id ? updatedFilter : filter)),
    );
    return updatedFilter;
  },

  deleteClipboardFilter(id: string): void {
    Filters.deleteOne(id);
    live.filters.update((filters) => filters.filter((filter) => filter.id !== id));
  },

  clearClipboardFilters(): void {
    Filters.deleteAll();
    live.filters.set([]);
  },
};