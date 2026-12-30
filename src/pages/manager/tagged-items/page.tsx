// The tagged items — one row per
// (kind, item) that carries at least one tag, filtered by the tag colors and
// the search, newest-tagged first. The list is a Scroll + Each, not a List.
//
// The rows are the shared ones: ClipboardItem and NoteItem from
// src/components/, the manager's BookmarkItem.
import { computed, signal } from "nsh";
import { Text, View, Scroll } from "nsh";
import {app, TAG_COLORS, type BookmarkEntry, type ClipperEntry, type NoteItem, type TagEntry, type TaggedItem, type TaggedItemKind} from "../../../state";
import { asPlainText } from "../../../utils/text";
import { ClipboardItem } from "../../../components/clipboard-item";
import { NoteItem as NoteItemRow } from "../../../components/note-item";
import { TAG_SWATCH_RGB } from "../../../components/tag-swatches";
import { FabButton } from "../../../components/fab";
import { Hint } from "../../../components/hint";
import { PageHeader } from "../components/page-header";
import { BookmarkItem } from "../bookmarks/row";

/** One tagged item: the row's data plus its tags and its newest tagging
 * time. */
interface TaggedManagerItem {
  kind: TaggedItemKind;
  item: ClipperEntry | BookmarkEntry | NoteItem;
  tags: TagEntry[];
  latestTaggedAt: string;
}

const getItemKey = (itemKind: TaggedItemKind, itemId: string): string =>
  `${itemKind}:${itemId}`;

export function TaggedItemsPage() {
  const showSearch = signal(false);
  const searchQuery = signal("");
  const selectedColorValues = signal<string[]>([]);

  const toggleSearch = (): void => {
    const shouldShow = !showSearch();
    showSearch.set(shouldShow);
    if (!shouldShow) {
      searchQuery.set("");
    }
  };

  const toggleColor = (kind: string): void => {
    selectedColorValues.update((selectedColors) =>
      selectedColors.includes(kind)
        ? selectedColors.filter((selectedColor) => selectedColor !== kind)
        : [...selectedColors, kind],
    );
  };

  const isColorSelected = (kind: string): boolean =>
    selectedColorValues().includes(kind);

  // The old page's taggedItems computed: group the assignments by item,
  // resolve each group's item, filter, then sort by the newest tagging.
  const taggedItems = computed<TaggedManagerItem[]>(() => {
    const tagsById = new Map(
      app.shared.tags.map((tag) => [tag.id, tag] as const),
    );
    const assignmentsByItem = new Map<string, TaggedItem[]>();

    for (const assignment of app.shared.taggedItems) {
      if (!tagsById.has(assignment.tag_id)) {
        continue;
      }
      const key = getItemKey(assignment.item_kind, assignment.item_id);
      const currentAssignments = assignmentsByItem.get(key) ?? [];
      currentAssignments.push(assignment);
      assignmentsByItem.set(key, currentAssignments);
    }

    const clipboardById = new Map(
      app.shared.entries.map((item) => [item.id, item]),
    );
    const bookmarksById = new Map(
      app.shared.bookmarks.map((item) => [item.id, item]),
    );
    const notesById = new Map(
      app.shared.notes.map((item) => [item.id, item]),
    );
    const items: TaggedManagerItem[] = [];

    for (const assignments of assignmentsByItem.values()) {
      const firstAssignment = assignments[0];
      if (!firstAssignment) {
        continue;
      }

      const tags = assignments
        .map((assignment) => tagsById.get(assignment.tag_id))
        .filter((tag): tag is TagEntry => Boolean(tag));
      const latestTaggedAt = assignments.reduce(
        (latest, assignment) =>
          assignment.timestamp > latest ? assignment.timestamp : latest,
        firstAssignment.timestamp,
      );

      switch (firstAssignment.item_kind) {
        case "clipboard": {
          const item = clipboardById.get(firstAssignment.item_id);
          if (item) {
            items.push({
              kind: "clipboard",
              item,
              tags,
              latestTaggedAt,
            });
          }
          break;
        }
        case "bookmark": {
          const item = bookmarksById.get(firstAssignment.item_id);
          if (item) {
            items.push({
              kind: "bookmark",
              item,
              tags,
              latestTaggedAt,
            });
          }
          break;
        }
        case "note": {
          const item = notesById.get(firstAssignment.item_id);
          if (item) {
            items.push({ kind: "note", item, tags, latestTaggedAt });
          }
          break;
        }
      }
    }

    return items
      .filter((item) => matchesColorFilter(item, selectedColorValues()))
      .filter((item) => matchesSearch(item, searchQuery()))
      .sort((left, right) =>
        right.latestTaggedAt.localeCompare(left.latestTaggedAt),
      );
  });

  const hasTaggedAssignments = computed(
    () => app.shared.taggedItems.length > 0,
  );

  const filterSummary = computed(() => {
    const selectedColorLabels = TAG_COLORS.filter((color) =>
      selectedColorValues().includes(color.value),
    ).map((color) => color.label);

    if (!selectedColorLabels.length) {
      return "Any tag";
    }
    return selectedColorLabels.join(", ");
  });

  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <PageHeader
        title="Tagged Items"
        placeholder="Search tagged items"
        showSearch={showSearch}
        searchQuery={searchQuery}
        onSearchQuery={(value) => searchQuery.set(value)}
        onToggleSearch={toggleSearch}
      />

      {/* the color filter row */}
      <View
        class="m-1 mt-0 rounded-lg border border-solid bg-slate-50/30 shadow-lg"
        style={{ padding: 12 }}
      >
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 12,
            width: "100%",
            minWidth: 0,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: 8,
            }}
          >
            <Each of={TAG_COLORS}>
              {(color) => (
                <View
                  tooltip={<Hint text={color().label} />}
                  onPress={() => toggleColor(color().value)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    cursor: "pointer",
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor: "rgb(51 65 85 / 0.3)",
                    boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
                    backgroundColor:
                      TAG_SWATCH_RGB[color().value] ?? TAG_SWATCH_RGB.slate,
                    outlineWidth: isColorSelected(color().value) ? 2 : 0,
                    outlineStyle: "solid",
                    outlineColor: "rgb(15 23 42)",
                    outlineOffset: 2,
                  }}
                  accessibilityLabel={color().label}
                />
              )}
            </Each>
          </View>

          <View style={{ flex: 1, minWidth: 0 }} />
          <View class="max-w-full">
            <Text
              class="text-xs font-medium text-slate-700 dark:text-slate-200"
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {filterSummary()}
            </Text>
          </View>
        </View>
      </View>

      {/* the rows */}
      <If
        when={taggedItems().length > 0}
        else={
          <View class="m-1">
            <Text>
              {hasTaggedAssignments()
                ? "No tagged items match the current filters."
                : "Tagged clipboard entries, notes, and bookmarks will appear here."}
            </Text>
          </View>
        }
      >
        <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
          <View style={{ flexDirection: "column", paddingVertical: 4 }}>
            <Each of={taggedItems()}>
              {(taggedItem) => {
                const item = taggedItem();
                switch (item.kind) {
                  case "clipboard":
                    return (
                      <ClipboardItem
                        entry={() => item.item as ClipperEntry}
                      />
                    );
                  case "bookmark":
                    return (
                      <BookmarkItem
                        entry={() => item.item as BookmarkEntry}
                      />
                    );
                  case "note":
                    return <NoteItemRow note={() => item.item as NoteItem} />;
                  default:
                    return null;
                }
              }}
            </Each>
          </View>
        </Scroll>
      </If>
    </View>
  );
}

// The old page's private filters, verbatim.
function matchesColorFilter(
  item: TaggedManagerItem,
  selectedColors: string[],
): boolean {
  if (!selectedColors.length) {
    return true;
  }
  const itemColors = new Set(item.tags.map((tag) => tag.kind));
  return selectedColors.every((selectedColor) => itemColors.has(selectedColor));
}

function matchesSearch(item: TaggedManagerItem, query: string): boolean {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return true;
  }

  const tagText = item.tags
    .map((tag) => tag.tag)
    .join(" ")
    .toLowerCase();
  if (tagText.includes(normalizedQuery)) {
    return true;
  }

  switch (item.kind) {
    case "clipboard": {
      const entry = item.item as ClipperEntry;
      if (entry.kind !== "Text") {
        return false;
      }
      return asPlainText(entry.entry as number[])
        .toLowerCase()
        .includes(normalizedQuery);
    }
    case "bookmark": {
      const entry = item.item as BookmarkEntry;
      return (
        entry.url.toLowerCase().includes(normalizedQuery) ||
        entry.text.toLowerCase().includes(normalizedQuery)
      );
    }
    case "note": {
      const entry = item.item as NoteItem;
      return entry.entry.toLowerCase().includes(normalizedQuery);
    }
  }

  return false;
}
