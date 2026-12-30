// The expanded note — a fixed
// fullscreen overlay over the window; the close button is the way out, as
// in the clipboard's expanded view. Shared by the widget and the manager
// windows; it renders only in the window whose row asked for it
// (`expandedNoteSource`).
import { computed, openUrl } from "nsh";
import { Text, View, Scroll } from "nsh";
import { currentWindow } from "nsh/desktop";
import { app } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { processText } from "../utils/text";
import { formatDate } from "../utils/format";

export function NoteItemDialog() {
  // This component's window: the expanded view renders only here when this
  // window's row opened it (currentWindow() is only meaningful in a
  // component's body, as the nsh docs say).
  const win = currentWindow();

  // The expanded note's text parts (empty while nothing is expanded).
  const parts = computed(() => {
    const note = app.widget.expandedNote;
    return note ? processText(note.entry) : [];
  });

  return (
    <If
      when={
        app.widget.expandedNote !== null &&
        app.widget.expandedNoteSource === win.id
      }
    >
      <View
        class="text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-neutral-900"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 100,
          flexDirection: "column",
        }}
      >
        {/* the header: the title, the times + swatches, the close button */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
            borderBottomWidth: 1,
            borderStyle: "solid",
            borderBottomColor: "rgb(0 0 0 / 0.1)",
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: "600" }}>Note</Text>
            <View
              class="text-sm text-slate-600"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: 8,
                rowGap: 4,
                paddingTop: 4,
              }}
            >
              <If when={app.widget.expandedNote?.updated_time}>
                <Text>
                  Updated: {formatDate(app.widget.expandedNote?.updated_time)}
                </Text>
              </If>
              <Text>
                Created: {formatDate(app.widget.expandedNote?.created_time)}
              </Text>
              <TagSwatches
                itemKind="note"
                itemId={() => app.widget.expandedNote?.id ?? ""}
              />
            </View>
          </View>
          <FabButton
            icon="close"
            tooltip="Close"
            onPress={() => (app.widget.expandedNote = null)}
            accessibilityLabel="Close expanded note"
          />
        </View>

        {/* the content: the note's parts, monospaced */}
        <Scroll
          style={{
            flex: 1,
            minHeight: 0,
            paddingHorizontal: 16,
            paddingVertical: 16,
          }}
        >
          <Text class="font-mono" style={{ fontSize: 14, lineHeight: 24 }}>
            <Each of={parts()} key="index">
              {(part) =>
                part().type === "text" ? (
                  <Text>{part().content}</Text>
                ) : (
                  <Text
                    class="cursor-pointer italic underline"
                    onPress={() => void openUrl(part().content)}
                  >
                    {part().content}
                  </Text>
                )
              }
            </Each>
          </Text>
        </Scroll>
      </View>
    </If>
  );
}
