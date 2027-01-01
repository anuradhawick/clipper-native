// The fullscreen expanded-item view's shell: the fixed layer over the
// window, the header (the title, the meta row, the close button) and the
// scrollable body. The clipboard, note and bookmark dialogs are its callers.
import { Text, View, Scroll } from "nsh";
import { JSX } from "nsh";
import { FabButton } from "./fab";
import { X } from "nsh-icon-lucide";

export interface ExpandedViewProps {
  /** The header's title. */
  title: string;
  /** The header's meta row (the timestamps + the tag swatches). */
  meta?: JSX.Element;
  /** The close button's press. */
  onClose: () => void;
  /** The close button's accessibility label. */
  accessibilityLabel?: string;
  /** The body. */
  children?: JSX.Element;
}

export function ExpandedView(props: ExpandedViewProps) {
  return (
    <View
      class="text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-neutral-900"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 100,
        flexDirection: "column",
      }}
    >
      {/* the header: the title, the meta row, the close button */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          borderBottomWidth: 1,
          borderStyle: "solid",
          borderBottomColor: "rgb(0 0 0 / 0.1)",
          paddingHorizontal: 16,
          paddingVertical: 12,
        }}
      >
        <View style={{ minWidth: 0, flexShrink: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: "600" }}>{props.title}</Text>
          <View
            class="text-sm text-slate-600"
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: 8,
              rowGap: 4,
              paddingTop: 4,
            }}
          >
            {props.meta}
          </View>
        </View>
        <FabButton
          icon={X}
          tooltip="Close"
          onPress={props.onClose}
          accessibilityLabel={props.accessibilityLabel}
        />
      </View>

      {/* the body */}
      <Scroll
        style={{
          flex: 1,
          minHeight: 0,
          paddingHorizontal: 16,
          paddingVertical: 16,
        }}
      >
        {props.children}
      </Scroll>
    </View>
  );
}
