// The manager's files page: the search header and the clear-all action
// over the shared files grid, with the empty note like the widget's. The
// cells are the shared FileIcon, which writes this window's own view state
// (`win`); the dropped files are the engine-wide mirror, so a drop in
// either window's grid shows in both.
import { Text, View } from "nsh";
import { app, actions } from "../../../state";
import type { WindowView } from "../../../state";
import { matchesFile } from "../../../utils/search";
import { FilesGrid } from "../../../components/files-grid";
import { FabButton } from "../../../components/fab";
import { BroomSparkles } from "nsh-icon-lucide";
import { PageHeader } from "../components/page-header";
import { useSearchableList } from "../components/use-searchable-list";

export interface FilesPageProps {
  /** The window's view state (this page's own window). */
  win: WindowView;
}

export function FilesPage(props: FilesPageProps) {
  const win = props.win;
  const list = useSearchableList(() => app.shared.files, matchesFile);

  const clearFiles = (): void => {
    win.confirm = {
      title: "Clear Files",
      message: "Are you sure you want to clear all files?",
      onConfirm: () => actions.deleteAllFiles(),
    };
  };

  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <PageHeader
        title="Files"
        placeholder="Search files"
        showSearch={list.showSearch}
        searchQuery={list.searchQuery}
        onSearchQuery={(value) => list.searchQuery.set(value)}
        onToggleSearch={list.toggleSearch}
        actions={
          <FabButton
            icon={BroomSparkles}
            tooltip="Clear all files"
            onPress={clearFiles}
          />
        }
      />
      <If when={list.filtered().length === 0}>
        <View class="m-1">
          <Text>Your files will appear here! 📁</Text>
        </View>
      </If>
      <FilesGrid win={win} files={list.filtered} />
    </View>
  );
}
