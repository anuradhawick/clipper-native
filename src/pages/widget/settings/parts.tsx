// The settings page's shared parts: the card class, the settings row, the
// inline "Are you sure?" confirmation and the settings patch — the one
// mirror-patch + row-write pair the six setting controls used to copy.
import { View, Text } from "nsh";
import { JSX } from "nsh";
import { app, actions } from "../../../state";
import type { SettingsEntry } from "clipper-native";
import { CARD_BASE } from "../../../components/classes";
import { Hint } from "../../../components/hint";

// The settings sections are the app's .wrapper cards.
export const CARD_CLASS = `${CARD_BASE} m-1 mt-0 flex relative p-2`;

/** Patches the settings row: the funnel lands the mirror (the controlled
 * controls read it) and the row write (which emits settings_changed,
 * re-applying idempotently). */
export const patchSettings = (patch: Partial<SettingsEntry>): void => {
  const next = { ...app.shared.settings, ...patch };
  actions.updateSettings(next);
};

// A settings row: the label on the leading edge, the control on the trailing
// one. The label is clamped to a single line with an ellipsis: the framework's
// flexbox shrinks nothing unless `flexShrink` says so, so without the shrink
// styles a long value (a path) pushes the row out of shape. A row whose label
// may be cut takes a `tooltip` — the hint the pointer rests on the label to
// see — carrying the value's full text.
export function SettingRow(props: {
  label: string;
  /** The hint shown while the pointer rests on the label: the value's full
   * text, for rows whose label may be ellipsized (paths). */
  tooltip?: string;
  children?: JSX.Element;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Text
        style={{
          flexShrink: 1,
          minWidth: 0,
          numberOfLines: 1,
          textOverflow: "ellipsis",
        }}
        tooltip={
          props.tooltip !== undefined ? (
            <Hint text={props.tooltip} />
          ) : undefined
        }
      >
        {props.label}
      </Text>
      {props.children}
    </View>
  );
}
