// One dropped file's grid cell, shared by the widget's and the
// manager's files pages — the format icon (80px drawn vector), the file
// name, a double-click opening the file and a right-click menu (the
// ContextMenu: a press outside closes it, as every other menu in the app's).
import { Text, View } from "nsh";
import type { FileEntry } from "clipper-native";
import { PressEvent } from "nsh";
import { ContextMenu, MenuItem } from "nsh/base";
import { openPath } from "nsh/desktop";
import { app, actions } from "../state";
import type { WindowView } from "../state";
import { Hint } from "./hint";
import { Icon } from "nsh-icon";
import {
  File,
  Folder,
  FolderArchive,
  FolderOpen,
  Image,
  Trash,
} from "nsh-icon-lucide";
import { POPUP_CLASS, MENU_ITEM_CLASS } from "./classes";

type FileFormat =
  "Zip" | "Image" | "Video" | "Audio" | "Text" | "Pdf" | "Unknown";

export interface FileIconProps {
  /** The window's view state (this icon's own window). */
  win: WindowView;
  /** The file, as a thunk. */
  item: () => FileEntry;
}

export function FileIcon(props: FileIconProps) {
  const win = props.win;
  const item = props.item;

  // The file format from the extension.
  const getFileFormat = (): FileFormat => {
    const ext = item().file.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "zip":
      case "gz":
      case "bz2":
        return "Zip";
      case "jpg":
      case "jpeg":
      case "png":
      case "gif":
        return "Image";
      case "mp4":
      case "avi":
        return "Video";
      case "mp3":
      case "wav":
        return "Audio";
      case "txt":
        return "Text";
      case "pdf":
        return "Pdf";
      default:
        return "Unknown";
    }
  };

  const deleteFile = (): void => {
    win.confirm = {
      title: `Delete ${item().fileType === "File" ? "File" : "Folder"}`,
      message: `Are you sure you want to delete "${item().file}"?`,
      onConfirm: () => actions.deleteFile(item().file),
    };
  };

  const openContainingFolder = (): void => {
    const path = app.shared.filesPath;
    if (path) {
      void openPath(path);
    }
  };

  // The double click: the second click of the pair.
  const onPress = (event: PressEvent): void => {
    if (event.clickCount === 2) {
      void openPath(item().clipperPath);
    }
  };

  const format = getFileFormat();

  return (
    <ContextMenu
      popupClass={POPUP_CLASS}
      trigger={
        <View
          class="rounded-lg border border-solid bg-slate-50/30 shadow-lg cursor-pointer flex flex-col items-center justify-center"
          style={{ aspectRatio: 1 }}
          tooltip={<Hint text="Double-click to open" />}
          onPress={onPress}
        >
          <View class="flex h-[80px] items-center justify-center">
            {item().fileType === "File" ? (
              // Lucide has no FolderZip or FileOpen; FolderArchive and File
              // stand in for the zip and the plain document
              <Icon
                icon={
                  format === "Zip"
                    ? FolderArchive
                    : format === "Image"
                      ? Image
                      : File
                }
                size={80}
              />
            ) : (
              <Icon icon={Folder} size={80} />
            )}
          </View>
          <View style={{ width: "90%" }}>
            <Text class="text-center truncate select-none">{item().file}</Text>
          </View>
        </View>
      }
    >
      <MenuItem
        class={MENU_ITEM_CLASS}
        onSelect={() => void openPath(item().clipperPath)}
      >
        <Icon icon={item().fileType === "File" ? File : FolderOpen} size={24} />
        <Text>{item().fileType === "File" ? "Open file" : "Open folder"}</Text>
      </MenuItem>
      <MenuItem class={MENU_ITEM_CLASS} onSelect={openContainingFolder}>
        <Icon icon={FolderOpen} size={24} />
        <Text>Open directory</Text>
      </MenuItem>
      <MenuItem class={MENU_ITEM_CLASS} onSelect={deleteFile}>
        <Icon icon={Trash} size={24} />
        <Text>Delete</Text>
      </MenuItem>
    </ContextMenu>
  );
}
