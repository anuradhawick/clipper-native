// One dropped file's grid cell — the
// format icon (80px ligature glyph), the file name, a double-click opening
// the file and a right-click menu (the ContextMenu with
// closeOnPressOutside={false}: right-clicking another cell closes this one
// and opens that one in one click, the row-list habit).
import { Text, View } from "nsh";
import type { PressEvent } from "nsh";
import { ContextMenu, MenuItem } from "nsh/base";
import { openPath, currentWindow } from "nsh/desktop";
import { app, actions, type FileEntry } from "../../../state";
import { Hint } from "../../../components/hint";
import { MaterialIcon } from "../../../components/material-icon";

const POPUP_CLASS =
  "min-w-44 rounded-lg bg-white p-1 shadow-lg dark:bg-neutral-800";
const ITEM_CLASS =
  "flex flex-row items-center gap-2 rounded-md px-3 py-2 cursor-pointer hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15";

type FileFormat =
  "Zip" | "Image" | "Video" | "Audio" | "Text" | "Pdf" | "Unknown";

export interface FileIconProps {
  /** The file, as a thunk. */
  item: () => FileEntry;
}

export function FileIcon(props: FileIconProps) {
  const win = currentWindow();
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
    actions.confirm(win.id, {
      title: `Delete ${item().fileType === "File" ? "File" : "Folder"}`,
      message: `Are you sure you want to delete "${item().file}"?`,
      onConfirm: () => actions.deleteFile(item().file),
    });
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
      closeOnPressOutside={false}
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
              <MaterialIcon
                name={
                  format === "Zip"
                    ? "folder_zip"
                    : format === "Image"
                      ? "image"
                      : "insert_drive_file"
                }
                style={{ fontSize: 80 }}
              />
            ) : (
              <MaterialIcon name="folder" style={{ fontSize: 80 }} />
            )}
          </View>
          <View style={{ width: "90%" }}>
            <Text class="text-center truncate select-none">{item().file}</Text>
          </View>
        </View>
      }
    >
      <MenuItem
        class={ITEM_CLASS}
        onSelect={() => void openPath(item().clipperPath)}
      >
        <MaterialIcon
          name={item().fileType === "File" ? "file_open" : "folder_open"}
        />
        <Text>{item().fileType === "File" ? "Open file" : "Open folder"}</Text>
      </MenuItem>
      <MenuItem class={ITEM_CLASS} onSelect={openContainingFolder}>
        <MaterialIcon name="folder_open" />
        <Text>Open directory</Text>
      </MenuItem>
      <MenuItem class={ITEM_CLASS} onSelect={deleteFile}>
        <MaterialIcon name="delete" />
        <Text>Delete</Text>
      </MenuItem>
    </ContextMenu>
  );
}
