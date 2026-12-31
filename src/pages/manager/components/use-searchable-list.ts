// The manager list pages' shared search state: the show/search signals, the
// toggle (which clears the query on hide) and the filtered list. Each page
// supplies its source and its predicate.
import { computed, signal, type Signal } from "nsh";

export interface SearchableList<T> {
  /** Whether the search field shows. */
  showSearch: () => boolean;
  /** The search query. */
  searchQuery: Signal<string>;
  /** Toggles the search field (clearing the query when hiding). */
  toggleSearch: () => void;
  /** The source, filtered by the query. */
  filtered: () => T[];
}

export function useSearchableList<T>(
  source: () => T[],
  matches: (item: T, query: string) => boolean,
): SearchableList<T> {
  const showSearch = signal(false);
  const searchQuery = signal("");

  const toggleSearch = (): void => {
    const shouldShow = !showSearch();
    showSearch.set(shouldShow);
    if (!shouldShow) {
      searchQuery.set("");
    }
  };

  const filtered = computed(() => {
    const query = searchQuery();
    if (!query) {
      return source();
    }
    return source().filter((item) => matches(item, query));
  });

  return { showSearch, searchQuery, toggleSearch, filtered };
}
