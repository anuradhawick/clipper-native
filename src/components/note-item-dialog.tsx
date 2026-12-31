// The expanded note — a fixed
// fullscreen overlay over the window; the close button is the way out, as
// in the clipboard's expanded view. Shared by the widget and the manager
// windows; it renders only in the window whose row asked for it (the
// note's `source`).
import { computed } from "nsh";
import { Text } from "nsh";
import { currentWindow } from "nsh/desktop";
import { app } from "../state";
import { TagSwatches } from "./tag-swatches";
import { ExpandedView } from "./expanded-view";
import { UrlParts } from "./url-parts";
import { processText } from "../utils/text";
import { formatDate } from "../utils/format";

export function NoteItemDialog() {
  // This component's window: the expanded view renders only here when this
  // window's row opened it (currentWindow() is only meaningful in a
  // component's body, as the nsh docs say).
  const win = currentWindow();

  // The expanded note's text parts (empty while nothing is expanded).
  const parts = computed(() => {
    const note = app.widget.expandedNote?.note;
    return note ? processText(note.entry) : [];
  });

  // This window's row opened it (the note's `source` is the window id).
  return (
    <If when={app.widget.expandedNote?.source === win.id}>
      <ExpandedView
        title="Note"
        accessibilityLabel="Close expanded note"
        onClose={() => (app.widget.expandedNote = null)}
        meta={
          <>
            <If when={app.widget.expandedNote?.note.updated_time}>
              <Text>
                Updated:{" "}
                {formatDate(app.widget.expandedNote?.note.updated_time)}
              </Text>
            </If>
            <Text>
              Created: {formatDate(app.widget.expandedNote?.note.created_time)}
            </Text>
            <TagSwatches
              itemKind="note"
              itemId={() => app.widget.expandedNote?.note.id ?? ""}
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
