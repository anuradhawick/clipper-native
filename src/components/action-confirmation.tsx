// The title / message / Cancel / Proceed dialog every destructive action
// goes through. The component reads its window's own confirm state (a prop);
// Proceed runs the queued action, Cancel (or the backdrop) just closes.
import { Text, View } from "nsh";
import { actions } from "../state";
import type { WindowView } from "../state";
import { TextButton } from "./text-button";
import { CenteredOverlay } from "./centered-overlay";

export interface ActionConfirmationProps {
  /** The window's view state (this dialog's own window). */
  win: WindowView;
}

export function ActionConfirmation(props: ActionConfirmationProps) {
  const win = props.win;
  const close = (): void => {
    win.confirm = null;
  };

  return (
    // The visibility is an `<If when=...>` binding: the engine re-runs the
    // binding on every signal write, while this component's body only re-runs
    // when the engine happens to schedule it. Inside the If, everything mounts
    // fresh on the flip and reads the current state.
    <If when={win.confirm !== null}>
      <CenteredOverlay open onClose={close} width={380}>
        <View style={{ flexDirection: "column", gap: 16 }}>
          <Text style={{ fontSize: 20, fontWeight: "600" }}>
            {win.confirm?.title}
          </Text>
          <Text style={{ fontSize: 14 }}>{win.confirm?.message}</Text>
          <View
            style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}
          >
            <TextButton onPress={close}>
              <Text style={{ fontSize: 14 }}>Cancel</Text>
            </TextButton>
            <TextButton
              onPress={() => {
                const data = win.confirm;
                if (!data) {
                  return;
                }
                const action = data.onConfirm;
                close();
                action();
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: "600" }}>Proceed</Text>
            </TextButton>
          </View>
        </View>
      </CenteredOverlay>
    </If>
  );
}
