// The error toasts: the bottom-right stack, one per backend error,
// auto-dismissed (7s, the DB error forever) with its close button.
import { Text, View } from "nsh";
import { app, actions } from "../state";
import { Hint } from "./hint";
import { MaterialIcon } from "./material-icon";

export function Toasts() {
  return (
    <View
      style={{
        position: "fixed",
        right: 8,
        bottom: 8,
        zIndex: 9999,
        flexDirection: "column",
        gap: 8,
      }}
    >
      <Each of={app.shared.toasts}>
        {(toast) => (
          <View
            style={{
              width: 260,
              minHeight: 44,
              borderRadius: 8,
              backgroundColor: "#bd362f",
              paddingTop: 8,
              paddingBottom: 8,
              paddingRight: 28,
              paddingLeft: 38,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 4px 12px rgb(0 0 0 / 0.25)",
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={{ fontSize: 12, fontWeight: "700", color: "#ffffff" }}
              >
                {toast().title}
              </Text>
              <Text style={{ fontSize: 11, color: "#ffffff" }}>
                {toast().message}
              </Text>
            </View>
            <View
              style={{ cursor: "pointer", padding: 2 }}
              tooltip={<Hint text="Dismiss" />}
              onPress={() => actions.dismissToast(toast().id)}
            >
              <MaterialIcon
                name="close"
                style={{ fontSize: 14, color: "#ffffff" }}
              />
            </View>
          </View>
        )}
      </Each>
    </View>
  );
}
