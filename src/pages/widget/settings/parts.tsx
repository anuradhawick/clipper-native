// The settings page's shared parts: the card class, the settings row, the
// inline "Are you sure?" confirmation and the settings patch — the one
// mirror-patch + row-write pair the six setting controls used to copy.
import { View, Text } from "nsh";
import { JSX } from "nsh";
import { app, actions } from "../../../state";
import type { SettingsEntry } from "clipper-native";
import { CARD_BASE } from "../../../components/classes";

// The settings sections are the app's .wrapper cards.
export const CARD_CLASS = `${CARD_BASE} m-1 mt-0 flex relative p-2`;

/** Patches the settings row: the mirror first (the controlled controls read
 * it while the handler runs), then the row write (which emits
 * settings_changed, landing silently). */
export const patchSettings = (patch: Partial<SettingsEntry>): void => {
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
