// The row of color dots showing the
// tags assigned to one item: the item's assignments from the shared mirror
// (refreshed by the tag-items events) joined with the tag metadata.
import { computed, Text } from "nsh";
import { View } from "nsh";
import { app } from "../state";
import { Hint } from "./hint";

// The swatch colors (the 500-level Tailwind hues).
export const TAG_SWATCH_RGB: Record<string, string> = {
  slate: "rgb(100 116 139)",
  cyan: "rgb(6 182 212)",
  blue: "rgb(59 130 246)",
  emerald: "rgb(16 185 129)",
  amber: "rgb(245 158 11)",
  rose: "rgb(244 63 94)",
};

export interface TagSwatchesProps {
  itemKind: string;
  /** The item's id, as a thunk: a List cell recycled for another item keeps
   * this component's body, so the id must be read inside the computed. */
  itemId: () => string;
}

export function TagSwatches(props: TagSwatchesProps) {
  // Re-runs when the item's assignments or the tag metadata changes.
  const assigned = computed(() => {
    const tagIds = app.shared.taggedItems
      .filter(
        (item) =>
          item.item_kind === props.itemKind && item.item_id === props.itemId(),
      )
      .map((item) => item.tag_id);
    return app.shared.tags
      .filter((tag) => tagIds.includes(tag.id))
      .sort((a, b) => a.tag.localeCompare(b.tag));
  });

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        overflow: "hidden",
        flexShrink: 1,
        minWidth: 0,
      }}
    >
      <Each of={assigned()}>
        {(tag) => (
          <View
            tooltip={<Hint text={tag().tag} />}
            style={{
              width: 9,
              height: 9,
              borderRadius: 999,
              flexShrink: 0,
              borderWidth: 1,
              borderStyle: "solid",
              borderColor: "rgb(15 23 42 / 0.32)",
              boxShadow: "0 1px 2px rgb(15 23 42 / 0.14)",
              backgroundColor:
                TAG_SWATCH_RGB[tag().kind] ?? TAG_SWATCH_RGB.slate,
            }}
          />
        )}
      </Each>
    </View>
  );
}
