// The dropped files grid (6 columns,
// wrapped in a Scroll, so files past the window's height stay reachable).
import { Text, View, Scroll } from "nsh";
import { app } from "../../../state";
import type { WindowView } from "../../../state";
import { FileIcon } from "./icon";

export interface FilesPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function FilesPage(props: FilesPageProps) {
  const win = props.win;
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        flexDirection: "column",
      }}
    >
      <If when={app.shared.files.length === 0}>
        <View class="m-1">
          <Text>Your files will appear here! 📁</Text>
        </View>
      </If>
      <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        <View
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(6, 1fr)",
            gap: 4, // gap-1
            paddingHorizontal: 4, // px-1
          }}
        >
          <Each of={app.shared.files}>
            {(file) => <FileIcon win={win} item={file} />}
          </Each>
        </View>
      </Scroll>
    </View>
  );
}
