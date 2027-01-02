// The full-window drop hint, shared by both windows: shown while OS files
// are dragged over the window. It stays mounted and its visibility is an
// opacity: mounting and unmounting it per drag event churns the window's
// layout (the flicker a drag showed). It never takes pointer input: taking
// it while the drag is over the window changes the widget under the
// pointer, and the native path answers that with a leave on the
// destination — the oscillation a drag showed.
import { Text, View } from "nsh";
import type { WindowView } from "../state";

export interface DragDropOverlayProps {
  /** The window's view state (this overlay's own window). */
  win: WindowView;
}

export function DragDropOverlay(props: DragDropOverlayProps) {
  const win = props.win;
  return (
    <View
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        opacity: win.dragOverlay ? 1 : 0,
        pointerEvents: "none",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgb(31 41 55 / 0.5)", // gray-800/50
      }}
    >
      <View
        style={{
          borderRadius: 8, // rounded-lg
          borderWidth: 2,
          borderStyle: "dashed",
          borderColor: "#d1d5db", // gray-300
          padding: 40, // p-10
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 18, color: "#ffffff" }}>
          Drag and drop files or folders here
        </Text>
      </View>
    </View>
  );
}
