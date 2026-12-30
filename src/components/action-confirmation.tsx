// The title / message
// / Cancel / Proceed dialog every destructive action goes through. The
// component reads the app state's `app.shared.confirm`; Proceed runs the queued
// action, Cancel (or the backdrop) just closes.
import { Text, View } from "nsh";
import { app, actions } from "../state";
import { TextButton } from "./text-button";
import { CenteredOverlay } from "./centered-overlay";

export function ActionConfirmation() {
  const close = () => actions.closeConfirm();

  return (
    // The visibility is an `<If when=...>` binding: the engine re-runs the
    // binding on every signal write, while this component's body only re-runs
    // when the engine happens to schedule it. Inside the If, everything mounts
    // fresh on the flip and reads the current state.
    <If when={app.shared.confirm !== null}>
      <CenteredOverlay open onClose={close} width={380}>
        <View style={{ flexDirection: "column", gap: 16 }}>
          <Text style={{ fontSize: 20, fontWeight: "600" }}>
            {app.shared.confirm?.title}
          </Text>
          <Text style={{ fontSize: 14 }}>{app.shared.confirm?.message}</Text>
          <View
            style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}
          >
            <TextButton onPress={close}>
              <Text style={{ fontSize: 14 }}>Cancel</Text>
            </TextButton>
            <TextButton
              onPress={() => {
                const data = app.shared.confirm;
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
