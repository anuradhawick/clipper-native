// The widget's files page: the empty note over the shared files grid.
import { Text, View } from "nsh";
import { app } from "../../../state";
import type { WindowView } from "../../../state";
import { FilesGrid } from "../../../components/files-grid";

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
      <FilesGrid win={win} files={() => app.shared.files} />
    </View>
  );
}
