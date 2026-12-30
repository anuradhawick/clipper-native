// The dialog that attaches tags
// to one item (a clipboard entry, a note). It reads the app state's
// `ui.tagDialog`; opening it loads the item's current tags and resets the
// draft.
import { computed, linkedSignal, Text, View, Scroll } from "nsh";
import { Checkbox, Input } from "nsh/base";
import { ui, live, actions, state, TAG_COLORS } from "../state";
import { FabButton } from "./fab";
import { TextButton } from "./text-button";
import { CenteredOverlay } from "./centered-overlay";
import { TAG_SWATCH_RGB } from "./tag-swatches";
import { Hint } from "./hint";

export function TagItemDialog() {
  // Opening the dialog for an item loads its tags and resets the draft.
  // The linked signals re-seat whenever
  // ui.tagDialog changes — the sanctioned way to follow a value (a signal
  // written in an effect makes the graph run again from inside a run).
  const selectedTagIds = linkedSignal(() => {
    const data = ui.tagDialog();
    if (!data) {
      return [];
    }
    return actions.readItemTags(data.itemKind, data.itemId).map((tag) => tag.id);
  });
  const newTag = linkedSignal(() => {
    ui.tagDialog();
    return "";
  });
  const newKind = linkedSignal(() => {
    ui.tagDialog();
    return TAG_COLORS[0].value;
  });

  const sortedTags = computed(() =>
    [...live.tags()].sort((a, b) => a.tag.localeCompare(b.tag)),
  );

  const createTag = async () => {
    const tag = newTag().trim();
    if (!tag) {
      return;
    }
    const savedTag = await actions.createTag(tag, newKind());
    if (savedTag) {
      selectedTagIds.update((ids) =>
        ids.includes(savedTag.id) ? ids : [...ids, savedTag.id],
      );
    }
    newTag.set("");
    newKind.set(TAG_COLORS[0].value);
  };

  const save = () => {
    const data = ui.tagDialog();
    if (!data) {
      return;
    }
    actions.setItemTags(data.itemKind, data.itemId, selectedTagIds());
    ui.tagDialog.set(null);
  };

  const close = () => ui.tagDialog.set(null);

  const toggleTag = (tagId: string) => {
    selectedTagIds.update((ids) =>
      ids.includes(tagId) ? ids.filter((id) => id !== tagId) : [...ids, tagId],
    );
  };

  return (
    // The visibility is an `<If when=...>` binding: the engine re-runs the
    // binding on every signal write, while this component's body only re-runs
    // when the engine happens to schedule it — it did not for this view, so
    // the dialog never opened at all. Inside the If, everything mounts fresh
    // on the flip and reads the current state.
    <If when={ui.tagDialog() !== null}>
      <CenteredOverlay open onClose={close} width={380}>
      <View style={{ flexDirection: "column", gap: 12, minWidth: 320 }}>
        <Text style={{ fontSize: 20, fontWeight: "600" }}>Tags</Text>

        {/* the new tag's name and color */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View
            class="rounded-lg border border-solid border-slate-400/50 bg-white/35"
            style={{ height: 40, width: 300, justifyContent: "center", paddingHorizontal: 8 }}
          >
            <Input
              value={newTag()}
              onChange={(e) => newTag.set(e.value)}
              onSubmit={() => createTag()}
              placeholder="Create tag"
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
          <FabButton
            icon="add"
            onPress={createTag}
            disabled={newTag().trim().length === 0}
            tooltip="Create tag"
          />
        </View>

        {/* the new tag's color */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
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
                  backgroundColor: TAG_SWATCH_RGB[color().value],
                  boxShadow:
                    newKind() === color().value
                      ? "0 0 0 2px rgb(15 23 42), 0 1px 2px 0 rgb(0 0 0 / 0.05)"
                      : "0 1px 2px 0 rgb(0 0 0 / 0.05)",
                }}
              />
            )}
          </Each>
        </View>

        {/* the item's tags, or the empty state */}
        <If
          when={sortedTags().length > 0}
          else={
            <View
              style={{
                borderRadius: 8,
                borderWidth: 1,
                borderStyle: "dashed",
                borderColor: "rgb(148 163 184 / 0.7)",
                backgroundColor: "rgb(255 255 255 / 0.35)",
                padding: 12,
              }}
            >
              <Text style={{ fontSize: 14 }}>Create a tag to attach it here.</Text>
            </View>
          }
        >
          <Scroll
            style={{
              maxHeight: 320,
              borderRadius: 8,
              borderWidth: 1,
              borderStyle: "solid",
              borderColor: "rgb(203 213 225 / 0.7)",
              backgroundColor: "rgb(255 255 255 / 0.35)",
              padding: 8,
            }}
          >
            <View style={{ flexDirection: "column", gap: 4 }}>
              <Each of={sortedTags()}>
                {(tag) => (
                  <Checkbox
                    checked={selectedTagIds().includes(tag().id)}
                    onChange={() => toggleTag(tag().id)}
                    style={{ borderRadius: 6, paddingHorizontal: 4 }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 999,
                          backgroundColor: TAG_SWATCH_RGB[tag().kind] ?? TAG_SWATCH_RGB.slate,
                        }}
                      />
                      <Text style={{ fontSize: 14 }}>{tag().tag}</Text>
                    </View>
                  </Checkbox>
                )}
              </Each>
            </View>
          </Scroll>
        </If>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <TextButton onPress={close}>
            <Text style={{ fontSize: 14 }}>Cancel</Text>
          </TextButton>
          <TextButton onPress={save}>
            <Text style={{ fontSize: 14, fontWeight: "600" }}>Save</Text>
          </TextButton>
        </View>
      </View>
      </CenteredOverlay>
    </If>
  );
}