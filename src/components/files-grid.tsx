// The managed files grid, shared by the widget's and the manager's files
// pages: 6 columns of FileIcon cells, wrapped in a Scroll, so files past
// the window's height stay reachable. The grid is the shared primitive;
// each window's page wears its own chrome (the widget's empty note, the
// manager's search header).
import { Scroll, View } from "nsh";
import type { FileEntry } from "clipper-native";
import type { WindowView } from "../state";
import { FileIcon } from "./file-icon";

export interface FilesGridProps {
  /** The window's view state (this grid's own window). */
  win: WindowView;
  /** The files to show, as a thunk: the page's source or its filtered
   * list (the read inside the thunk is what tracks). */
  files: () => FileEntry[];
}

export function FilesGrid(props: FilesGridProps) {
  const files = props.files();
  return (
    <Scroll style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <View
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(6, 1fr)",
          gap: 4, // gap-1
          paddingHorizontal: 4, // px-1
        }}
      >
        <Each of={files}>
          {(file) => <FileIcon win={props.win} item={file} />}
        </Each>
      </View>
    </Scroll>
  );
}
