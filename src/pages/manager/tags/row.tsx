// One tag card — the color dot, the tag
// name, the color's label and the edit / delete buttons. The row stays dumb
// (callbacks) and the page owns the edit dialog and the delete confirmation.
import { Text, View } from "nsh";
import type { TagItem } from "clipper-native";
import { app, TAG_COLORS } from "../../../state";
import { TAG_SWATCH_RGB } from "../../../components/tag-swatches";
import { FabButton } from "../../../components/fab";
import { SquarePen, Trash } from "nsh-icon-lucide";
import { Hint } from "../../../components/hint";

export interface TagItemProps {
  /** The tag, as a thunk (the grid cell's item). */
  tag: () => TagItem;
  onEdit: (tag: TagItem) => void;
  onDelete: (tag: TagItem) => void;
}

export function TagItem(props: TagItemProps) {
  const colorLabel = (): string => {
    const kind = props.tag().kind;
    return TAG_COLORS.find((color) => color.value === kind)?.label ?? kind;
  };

  return (
    <View
      class="rounded-lg border border-solid bg-slate-50/30"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 56,
        minWidth: 0,
        overflow: "hidden",
        marginTop: 0,
        marginHorizontal: 4,
        marginBottom: 4,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderColor: "rgb(0 0 0 / 0.1)",
        boxShadow:
          "0 6px 10px -6px rgb(0 0 0 / 0.22), 0 2px 4px -3px rgb(0 0 0 / 0.16)",
      }}
    >
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        {/* the color dot */}
        <View
          tooltip={<Hint text={colorLabel()} />}
          style={{
            width: 13.6,
            height: 13.6,
            flexShrink: 0,
            borderRadius: 999,
            backgroundColor:
              TAG_SWATCH_RGB[props.tag().kind] ?? TAG_SWATCH_RGB.slate,
          }}
        />
        <View style={{ minWidth: 0, flexDirection: "column" }}>
          <View style={{ overflow: "hidden" }}>
            <Text
              style={{
                fontWeight: "600",
                numberOfLines: 1,
                textOverflow: "ellipsis",
              }}
            >
              {props.tag().tag}
            </Text>
          </View>
          <Text class="text-xs text-slate-700">{colorLabel()}</Text>
        </View>
      </View>

      <View
        style={{
          flexShrink: 0,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        }}
      >
        <FabButton
          icon={SquarePen}
          onPress={() => props.onEdit(props.tag())}
          tooltip="Edit tag"
          accessibilityLabel="Edit tag"
        />
        <FabButton
          icon={Trash}
          onPress={() => props.onDelete(props.tag())}
          tooltip="Delete tag"
          accessibilityLabel="Delete tag"
        />
      </View>
    </View>
  );
}
