// The overlays every window mounts: the error toasts, the action
// confirmation and the tag dialog, plus the two expanded-item views. The
// window's view state (`win`) is a prop: the dialogs read and write this
// window's own state, so each window's overlays act only on that window.
// (The toasts are app-wide — `app.shared` — so they need no window.)
import type { WindowView } from "../state";
import { Toasts } from "./toasts";
import { ActionConfirmation } from "./action-confirmation";
import { TagItemDialog } from "./tag-item-dialog";
import { ClipboardItemDialog } from "./clipboard-item-dialog";
import { NoteItemDialog } from "./note-item-dialog";

export interface WindowOverlaysProps {
  /** The window's view state. */
  win: WindowView;
}

export function WindowOverlays(props: WindowOverlaysProps) {
  const win = props.win;
  return (
    <>
      <Toasts />
      <ActionConfirmation win={win} />
      <TagItemDialog win={win} />
      <ClipboardItemDialog win={win} />
      <NoteItemDialog win={win} />
    </>
  );
}
