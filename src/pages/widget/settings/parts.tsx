// The settings page's shared parts: the card class, the settings row, the
// inline "Are you sure?" confirmation and the settings patch — the one
// mirror-patch + row-write pair the six setting controls used to copy.
import { View, Text } from "nsh";
import type { JSX } from "nsh";
import { app, actions, type Settings } from "../../../state";
import { FabButton } from "../../../components/fab";
import { TextButton } from "../../../components/text-button";
import { CARD_BASE } from "../../../components/classes";

// The settings sections are the app's .wrapper cards.
export const CARD_CLASS = `${CARD_BASE} m-1 mt-0 flex relative p-2`;

/** Patches the settings row: the mirror first (the controlled controls read
 * it while the handler runs), then the row write (which emits
 * settings_changed, landing silently). */
export const patchSettings = (patch: Partial<Settings>): void => {
  const next = { ...app.shared.settings, ...patch };
  app.shared.settings = next;
  actions.updateSettings(next);
};

// A settings row: the label on the leading edge, the control on the trailing
// one.
export function SettingRow(props: { label: string; children?: JSX.Element }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Text>{props.label}</Text>
      {props.children}
    </View>
  );
}

// The inline "Are you sure?" confirmation: the delete button flips to the
// cancel/proceed pair until answered.
export function InlineConfirm(props: {
  prompted: { (): boolean; set: (value: boolean) => void };
  /** The delete button's icon. */
  icon: string;
  /** The delete button's tooltip. */
  tooltip: string;
  /** The delete button's accessibility label. */
  accessibilityLabel?: string;
  onCancel: () => void;
  onProceed: () => void;
}) {
  return (
    <If
      when={props.prompted()}
      else={
        <FabButton
          icon={props.icon}
          tooltip={props.tooltip}
          accessibilityLabel={props.accessibilityLabel}
          onPress={() => props.prompted.set(true)}
        />
      }
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Text>Are you sure?</Text>
        <TextButton style={{ width: 95 }} onPress={props.onCancel}>
          <Text style={{ fontSize: 14 }}>Cancel</Text>
        </TextButton>
        <TextButton style={{ width: 95 }} onPress={props.onProceed}>
          <Text style={{ fontSize: 14, color: "#f87171" }}>Proceed</Text>
        </TextButton>
      </View>
    </If>
  );
}
