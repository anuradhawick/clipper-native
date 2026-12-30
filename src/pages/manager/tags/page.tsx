// The manager's tag management — the
// new-tag form (the name + the color + the add button) and the tag cards
// grid.
import { signal } from "nsh";
import { Text, View, Scroll } from "nsh";
import { Input } from "nsh/base";
import { ui, live, actions, state, TAG_COLORS, type TagEntry } from "../../../state";
import { TAG_SWATCH_RGB } from "../../../components/tag-swatches";
import { FabButton } from "../../../components/fab";
import { Hint } from "../../../components/hint";
import { TagItem } from "./row";

export function TagsPage() {
  const newTag = signal("");
  const newKind = signal(TAG_COLORS[0].value);

  const createTag = async (): Promise<void> => {
    await actions.createTag(newTag(), newKind());
    newTag.set("");
    newKind.set(TAG_COLORS[0].value);
  };

  const editTag = (tag: TagEntry): void => ui.tagEdit.set(tag);

  const deleteTag = (tag: TagEntry): void => {
    actions.confirm({
      title: "Delete Tag",
      message: `Delete "${tag.tag}" and remove it from tagged items?`,
      onConfirm: () => actions.deleteTag(tag.id),
    });
  };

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
      {/* the title card */}
      <View
        class="m-1 mt-0 rounded-lg border border-solid bg-slate-50/30 shadow-lg"
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}
      >
        <Text style={{ fontSize: 18, fontWeight: "700" }}>Tags</Text>
      </View>

      <View
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* the new-tag form */}
        <View
          class="m-1 mt-0 rounded-lg border border-solid bg-slate-50/30 shadow-lg"
          style={{ padding: 12 }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              width: "100%",
            }}
          >
            <View
              class="rounded-lg border border-solid border-slate-400/50 bg-white/35"
              style={{
                height: 40,
                width: 300,
                justifyContent: "center",
                paddingHorizontal: 8,
              }}
            >
              <Input
                value={newTag()}
                onChange={(event) => newTag.set(event.value)}
                onSubmit={() => void createTag()}
                placeholder="New tag"
                style={{
                  flex: 1,
                  backgroundColor: "transparent",
                  borderWidth: 0,
                  placeholderColor:
                    state.selectedLighting() === "dark"
                      ? "rgb(148 163 184)"
                      : "rgb(71 85 105)",
                }}
              />
            </View>

            {/* the new tag's color */}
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
                    onPress={() => newKind.set(color().value)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 999,
                      cursor: "pointer",
                      borderWidth: 1,
                      borderStyle: "solid",
                      borderColor: "rgb(51 65 85 / 0.3)",
                      boxShadow:
                        newKind() === color().value
                          ? "0 0 0 2px rgb(15 23 42), 0 1px 2px 0 rgb(0 0 0 / 0.05)"
                          : "0 1px 2px 0 rgb(0 0 0 / 0.05)",
                      backgroundColor: TAG_SWATCH_RGB[color().value],
                    }}
                    accessibilityLabel={color().label}
                  />
                )}
              </Each>
            </View>

            <View style={{ flex: 1, minWidth: 0 }} />
            <FabButton
              icon="add"
              onPress={() => void createTag()}
              disabled={newTag().trim().length === 0}
              tooltip="Create tag"
              tooltipDelay={1000}
            />
          </View>
        </View>

        {/* the tag cards, or the empty state */}
        <If
          when={live.tags().length > 0}
          else={
            <View class="m-1">
              <Text>
                Create tags to organize your items.
              </Text>
            </View>
          }
        >
          <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            {/* the grid; View has no overflow auto, so it scrolls */}
            <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
              <View
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 4,
                  minWidth: 0,
                }}
              >
                <Each of={live.tags()}>
                  {(tag) => (
                    <TagItem
                      tag={tag}
                      onEdit={editTag}
                      onDelete={deleteTag}
                    />
                  )}
                </Each>
              </View>
            </Scroll>
          </View>
        </If>
      </View>
    </View>
  );
}
