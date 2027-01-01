// The expanded note — a fixed
// fullscreen overlay over the window; the close button is the way out, as
// in the clipboard's expanded view. Shared by the widget and the manager
// windows; each window shows only its own expanded note (the row's window
// state is a prop).
import { computed } from "nsh";
import { Text } from "nsh";
import type { WindowView } from "../state";
import { TagSwatches } from "./tag-swatches";
import { ExpandedView } from "./expanded-view";
import { UrlParts } from "./url-parts";
import { processText } from "../utils/text";
import { formatDate } from "../utils/format";

export interface NoteItemDialogProps {
  /** The window's view state (this dialog's own window). */
  win: WindowView;
}

export function NoteItemDialog(props: NoteItemDialogProps) {
  const win = props.win;

  // The expanded note's text parts (empty while nothing is expanded).
  const parts = computed(() => {
    const note = win.expandedNote;
    return note ? processText(note.entry) : [];
  });

  return (
    <If when={win.expandedNote !== null}>
      <ExpandedView
        title="Note"
        accessibilityLabel="Close expanded note"
        onClose={() => (win.expandedNote = null)}
        meta={
          <>
            <If when={win.expandedNote?.updated_time}>
              <Text>Updated: {formatDate(win.expandedNote?.updated_time)}</Text>
            </If>
            <Text>Created: {formatDate(win.expandedNote?.created_time)}</Text>
            <TagSwatches
              itemKind="note"
              itemId={() => win.expandedNote?.id ?? ""}
            />
          </>
        }
      >
        <Text class="font-mono" style={{ fontSize: 14, lineHeight: 24 }}>
          <UrlParts parts={parts} />
        </Text>
      </ExpandedView>
    </If>
  );
}
