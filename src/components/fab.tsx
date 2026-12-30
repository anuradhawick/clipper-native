// The round 40px icon button. The surface wears the theme's `primary`
// token class, which the engine re-styles live from the cssVars layer
// (setTheme) — no dependence on when a component body re-runs.
import { Text, View } from "nsh";
import type { JSX, ViewStyle } from "nsh";
import { MaterialIcon } from "./material-icon";
import { Hint } from "./hint";

export interface FabButtonProps {
  /** The Material icon's name (the ligature); when set, it is the button's content. */
  icon?: string;
  /** The icon's size in points. */
  iconSize?: number;
  onPress?: () => void;
  /** The tooltip's text. */
  tooltip?: string;
  /** The tooltip's show delay. */
  tooltipDelay?: number;
  disabled?: boolean;
  /** Extra classes over the base ones. */
  class?: string;
  style?: ViewStyle;
  accessibilityLabel?: string;
  /** A badge's text at the button's end. */
  badge?: string;
  children?: JSX.Element;
}

export function FabButton(props: FabButtonProps) {
  // The surface wears the theme's primary token class, not an inline
  // clipper-bg gradient: the engine re-styles token classes live from the
  // cssVars layer (setTheme), with no dependence on when a component body
  // happens to re-run — a body-read style went stale on views mounted at
  // startup while later-mounted ones followed, splitting the nav bar's
  // colours.
  return (
    <View
      class={`w-10 h-10 rounded-full cursor-pointer flex items-center justify-center shadow-lg bg-primary ${
        props.disabled ? "opacity-50 cursor-default" : ""
      } ${props.class ?? ""}`}
      style={
        props.disabled ? { ...props.style, cursor: "default" } : props.style
      }
      onPress={props.disabled ? undefined : props.onPress}
      tooltip={
        props.tooltip !== undefined ? (
          <Hint text={props.tooltip} delay={props.tooltipDelay ?? 500} />
        ) : undefined
      }
      accessibilityLabel={props.accessibilityLabel}
    >
      {props.icon !== undefined ? (
        <MaterialIcon
          name={props.icon}
          style={{ fontSize: props.iconSize ?? 24 }}
        />
      ) : (
        props.children
      )}
      {props.badge !== undefined ? (
        <View
          style={{
            position: "absolute",
            top: -4,
            right: -4,
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            paddingHorizontal: 4,
            backgroundColor: "#ef4444",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 10, color: "#ffffff", fontWeight: "700" }}>
            {props.badge}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
