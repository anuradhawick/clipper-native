// The red count pill: a FAB's badge, the nav pane's paused-watcher "-".
import { Text, View } from "nsh";

export interface BadgeProps {
  /** The badge's text. */
  text: string;
}

export function Badge(props: BadgeProps) {
  return (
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
        {props.text}
      </Text>
    </View>
  );
}
