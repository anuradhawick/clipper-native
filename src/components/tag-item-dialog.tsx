// The dialog that attaches tags to one item (a clipboard entry, a note).
// It reads its window's own tagDialog state; opening it loads the item's
// current tags and resets the draft.
import { computed, linkedSignal, Text, View, Scroll } from "nsh";
import { currentWindow } from "nsh/desktop";
import { Input } from "nsh/base";
import { MaterialIcon } from "./material-icon";
import { app, actions, windowStateOf, TAG_COLORS } from "../state";
import { FabButton } from "./fab";
import { TextButton } from "./text-button";
import { CenteredOverlay } from "./centered-overlay";
import { TAG_SWATCH_RGB } from "./tag-swatches";
import { Hint } from "./hint";

// The tag chips wear the app's row hover recipe, rounder and tighter.
const CHIP_CLASS =
  "cursor-pointer rounded-full border border-solid px-3 py-1 hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15";

export function TagItemDialog() {
  const win = currentWindow();
  // Opening the dialog for an item loads its tags and resets the draft.
  // The linked signals re-seat whenever
  // windowStateOf(win.id).tagDialog changes — the sanctioned way to follow a value (a signal
  // written in an effect makes the graph run again from inside a run).
  const selectedTagIds = linkedSignal(() => {
    const data = windowStateOf(win.id).tagDialog;
    if (!data) {
      return [];
    }
    return actions
      .readItemTags(data.itemKind, data.itemId)
      .map((tag) => tag.id);
  });
  const newTag = linkedSignal(() => {
    windowStateOf(win.id).tagDialog;
    return "";
  });
  const newKind = linkedSignal(() => {
    windowStateOf(win.id).tagDialog;
    return TAG_COLORS[0].value;
  });

  const sortedTags = computed(() =>
    [...app.shared.tags].sort((a, b) => a.tag.localeCompare(b.tag)),
  );

  // The two rows: what this item carries, and what it could carry.
  const attachedTags = computed(() => {
    const ids = selectedTagIds();
    return sortedTags().filter((tag) => ids.includes(tag.id));
  });
  const availableTags = computed(() => {
    const ids = selectedTagIds();
    return sortedTags().filter((tag) => !ids.includes(tag.id));
  });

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
    const data = windowStateOf(win.id).tagDialog;
    if (!data) {
      return;
    }
    actions.setItemTags(data.itemKind, data.itemId, selectedTagIds());
    windowStateOf(win.id).tagDialog = null;
  };

  const close = () => (windowStateOf(win.id).tagDialog = null);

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
    <If when={windowStateOf(win.id).tagDialog !== null}>
      <CenteredOverlay open onClose={close} width={380}>
        <View style={{ flexDirection: "column", gap: 12, minWidth: 320 }}>
          <Text style={{ fontSize: 20, fontWeight: "600" }}>Tags</Text>

          {/* the new tag's name and color */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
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
                onChange={(e) => newTag.set(e.value)}
                onSubmit={() => createTag()}
                placeholder="Create tag"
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
            <FabButton
              icon="add"
              onPress={createTag}
              disabled={newTag().trim().length === 0}
              tooltip="Create tag"
            />
          </View>

          {/* the new tag's color */}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "space-between",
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
                <Text style={{ fontSize: 14 }}>
                  Create a tag to attach it here.
                </Text>
              </View>
            }
          >
            <Scroll
              style={{
                maxHeight: 260,
                borderRadius: 8,
                borderWidth: 1,
                borderStyle: "solid",
                borderColor: "rgb(203 213 225 / 0.7)",
                backgroundColor: "rgb(255 255 255 / 0.35)",
                padding: 8,
              }}
            >
              <View style={{ flexDirection: "column", gap: 10 }}>
                {/* the tags this item carries: click one to detach it */}
                <View style={{ flexDirection: "column", gap: 6 }}>
                  <Text class="text-xs text-slate-700 dark:text-slate-300">
                    Attached
                  </Text>
                  <View
                    style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
                  >
                    <If when={attachedTags().length > 0}>
                      <Each of={attachedTags()}>
                        {(tag) => (
                          <View
                            class={CHIP_CLASS}
                            style={{
                              borderColor: "rgb(203 213 225 / 0.7)",
                              backgroundColor: "rgb(255 255 255 / 0.35)",
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 6,
                            }}
                            onPress={() => toggleTag(tag().id)}
                          >
                            <View
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 999,
                                backgroundColor:
                                  TAG_SWATCH_RGB[tag().kind] ??
                                  TAG_SWATCH_RGB.slate,
                              }}
                            />
                            <Text style={{ fontSize: 14 }}>{tag().tag}</Text>
                            <MaterialIcon
                              name="close"
                              style={{ fontSize: 14 }}
                            />
                          </View>
                        )}
                      </Each>
                    </If>
                    <If when={attachedTags().length === 0}>
                      <Text
                        class="text-xs text-slate-700 dark:text-slate-300"
                        style={{ paddingVertical: 4 }}
                      >
                        Nothing attached yet — click a tag below to attach it.
                      </Text>
                    </If>
                  </View>
                </View>

                {/* the tags it could carry: click one to attach it */}
                <View style={{ flexDirection: "column", gap: 6 }}>
                  <Text class="text-xs text-slate-700 dark:text-slate-300">
                    Available
                  </Text>
                  <View
                    style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
                  >
                    <If when={availableTags().length > 0}>
                      <Each of={availableTags()}>
                        {(tag) => (
                          <View
                            class={CHIP_CLASS}
                            style={{
                              borderColor: "rgb(203 213 225 / 0.7)",
                              backgroundColor: "rgb(255 255 255 / 0.35)",
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 6,
                            }}
                            onPress={() => toggleTag(tag().id)}
                          >
                            <View
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 999,
                                backgroundColor:
                                  TAG_SWATCH_RGB[tag().kind] ??
                                  TAG_SWATCH_RGB.slate,
                              }}
                            />
                            <Text style={{ fontSize: 14 }}>{tag().tag}</Text>
                          </View>
                        )}
                      </Each>
                    </If>
                    <If when={availableTags().length === 0}>
                      <Text
                        class="text-xs text-slate-700 dark:text-slate-300"
                        style={{ paddingVertical: 4 }}
                      >
                        Every tag is attached.
                      </Text>
                    </If>
                  </View>
                </View>
              </View>
            </Scroll>
          </If>
          <View
            style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}
          >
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
