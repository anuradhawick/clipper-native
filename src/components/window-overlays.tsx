// The overlays every window mounts: the error toasts, the action
// confirmation and the tag dialog, plus the two expanded-item views (each
// renders only in the window whose row asked for it — the source-window
// signals in the state). The windows' own extras (the widget's drag hint,
// the manager's tag-edit and bookmark dialogs) sit beside this.
import { Toasts } from "./toasts";
import { ActionConfirmation } from "./action-confirmation";
import { TagItemDialog } from "./tag-item-dialog";
import { ClipboardItemDialog } from "./clipboard-item-dialog";
import { NoteItemDialog } from "./note-item-dialog";

export function WindowOverlays() {
  return (
    <>
      <Toasts />
      <ActionConfirmation />
      <TagItemDialog />
      <ClipboardItemDialog />
      <NoteItemDialog />
    </>
  );
}
