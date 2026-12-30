// The full-window drop hint
// shown while OS files are dragged over the window.
import { Text, View } from "nsh";
import { ui } from "../../../state";

export function DragDropOverlay() {
  return (
    <If when={ui.dragOverlay()}>
      <View class="fixed inset-0 z-50 flex items-center justify-center bg-gray-800/50 backdrop-blur-sm">
        <View class="rounded-lg border-2 border-dashed border-gray-300 p-10 text-center">
          <Text class="text-lg text-white">
            Drag and drop files or folders here
          </Text>
        </View>
      </View>
    </If>
  );
}