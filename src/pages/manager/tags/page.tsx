// The manager's tag management — the
// new-tag form (the name + the color + the add button) and the tag cards
// grid.
//
// The window's view state (`win`) is a prop: the page writes this window's
// own tag-edit dialog and confirmation.
import { signal } from "nsh";
import type { TagItem } from "clipper-native";
import { Text, View, Scroll } from "nsh";
import { Input } from "nsh/base";
import { app, actions, TAG_COLORS } from "../../../state";
import type { WindowView } from "../../../state";
import { FabButton } from "../../../components/fab";
import { Plus } from "nsh-icon-lucide";
import { ColorSwatchPicker } from "../../../components/color-swatch-picker";
import { TagItem as TagItemRow } from "./row";
import { CARD_BASE } from "../../../components/classes";

export interface TagsPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function TagsPage(props: TagsPageProps) {
  const win = props.win;
  const newTag = signal("");
  const newKind = signal(TAG_COLORS[0].value);

  const createTag = async (): Promise<void> => {
    await actions.createTag(newTag(), newKind());
    newTag.set("");
    newKind.set(TAG_COLORS[0].value);
  };

  const editTag = (tag: TagItem): void => {
    win.tagEdit = tag;
  };

  const deleteTag = (tag: TagItem): void => {
    win.confirm = {
      title: "Delete Tag",
      message: `Delete "${tag.tag}" and remove it from tagged items?`,
      onConfirm: () => actions.deleteTag(tag.id),
    };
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
        class={`${CARD_BASE} m-1 mt-0`}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        }}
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
        <View class={`${CARD_BASE} m-1 mt-0`} style={{ padding: 12 }}>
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
                    app.shared.selectedLighting === "dark"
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
              <ColorSwatchPicker
                selected={(value) => newKind() === value}
                onPick={(value) => newKind.set(value)}
              />
            </View>

            <View style={{ flex: 1, minWidth: 0 }} />
            <FabButton
              icon={Plus}
              onPress={() => void createTag()}
              disabled={newTag().trim().length === 0}
              tooltip="Create tag"
            />
          </View>
        </View>

        {/* the tag cards, or the empty state */}
        <If
          when={app.shared.tags.length > 0}
          else={
            <View class="m-1">
              <Text>Create tags to organize your items.</Text>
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
                <Each of={app.shared.tags}>
                  {(tag) => (
                    <TagItemRow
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
