// The tag editor — the name field
// and the color swatches, Cancel / Save. The Save button stays disabled
// while the name is blank.
//
// The dialog reads the window's own `tagEdit` state (a prop); the manager
// shell mounts it once.
import { linkedSignal } from "nsh";
import type { TagItem } from "clipper-native";
import { Text, View } from "nsh";
import { Dialog, Input } from "nsh/base";
import { actions, TAG_COLORS } from "../../../state";
import type { WindowView } from "../../../state";
import { TAG_SWATCH_RGB } from "../../../components/tag-swatches";
import { TextButton } from "../../../components/text-button";
import { Hint } from "../../../components/hint";

export interface TagEditDialogProps {
  /** The window's view state (this dialog's own window). */
  win: WindowView;
}

export function TagEditDialog(props: TagEditDialogProps) {
  const win = props.win;
  // Opening the dialog for a tag seeds the draft. The linked signals re-seat
  // whenever the window's tagEdit changes — the sanctioned way to follow a
  // value (a signal written in an effect makes the graph run again from
  // inside a run).
  const draftTag = linkedSignal(() => {
    const tag = win.tagEdit;
    return tag ? tag.tag : "";
  });
  const draftKind = linkedSignal(() => {
    const tag = win.tagEdit;
    return tag?.kind || TAG_COLORS[0].value;
  });

  const close = (): void => {
    win.tagEdit = null;
  };

  const save = (): void => {
    const tag = win.tagEdit;
    if (!tag || draftTag().trim().length === 0) {
      return;
    }
    actions.updateTag(tag.id, draftTag(), draftKind());
    close();
  };

  return (
    // The visibility is an `<If when=...>` binding (the engine re-runs the
    // binding on every signal write; the component body's own re-runs are the
    // engine's to schedule), so the dialog mounts fresh on every open.
    <If when={win.tagEdit !== null}>
      <Dialog
        open
        onClose={close}
        onCancel={close}
        class="rounded-xl bg-white dark:bg-neutral-800 shadow-2xl flex flex-col gap-4 p-6"
        backdropClass="bg-black/40"
      >
        <View style={{ flexDirection: "column", gap: 12, minWidth: 320 }}>
          <Text style={{ fontSize: 20, fontWeight: "600" }}>Edit Tag</Text>

          <View
            class="rounded-lg border border-solid border-slate-400/50 bg-white/35"
            style={{
              height: 40,
              width: "100%",
              justifyContent: "center",
              paddingHorizontal: 8,
            }}
          >
            <Input
              value={draftTag()}
              onChange={(event) => draftTag.set(event.value)}
              onSubmit={save}
              placeholder="Tag name"
              accessibilityLabel="Tag name"
              style={{
                flex: 1,
                backgroundColor: "transparent",
                borderWidth: 0,
              }}
            />
          </View>

          {/* the tag's color */}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: 8,
              marginVertical: 8,
            }}
          >
            <Each of={TAG_COLORS}>
              {(color) => (
                <View
                  tooltip={<Hint text={color().label} />}
                  onPress={() => draftKind.set(color().value)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    cursor: "pointer",
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor: "rgb(51 65 85 / 0.3)",
                    boxShadow:
                      draftKind() === color().value
                        ? "0 0 0 2px rgb(15 23 42), 0 1px 2px 0 rgb(0 0 0 / 0.05)"
                        : "0 1px 2px 0 rgb(0 0 0 / 0.05)",
                    backgroundColor: TAG_SWATCH_RGB[color().value],
                  }}
                  accessibilityLabel={color().label}
                />
              )}
            </Each>
          </View>

          <View
            style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}
          >
            <TextButton onPress={close}>
              <Text style={{ fontSize: 14 }}>Cancel</Text>
            </TextButton>
            <TextButton
              onPress={save}
              disabled={draftTag().trim().length === 0}
            >
              <Text style={{ fontSize: 14, fontWeight: "600" }}>Save</Text>
            </TextButton>
          </View>
        </View>
      </Dialog>
    </If>
  );
}
