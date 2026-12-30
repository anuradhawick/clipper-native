// The expanded clipboard
// item: a fixed fullscreen overlay over the window — the close button is
// the way out. Shared by the widget and the manager windows; it renders
// only in the window whose row asked for it (`expandedEntrySource`).
import { computed, Image, openUrl } from "nsh";
import { Text, View, Scroll } from "nsh";
import { currentWindow } from "nsh/desktop";
import { app, type ClipperEntry } from "../state";
import { TagSwatches } from "./tag-swatches";
import { FabButton } from "./fab";
import { processBytes } from "../utils/text";
import { formatDate } from "../utils/format";

export function ClipboardItemDialog() {
  // This component's window: the expanded view renders only here when this
  // window's row opened it (currentWindow() is only meaningful in a
  // component's body, as the nsh docs say).
  const win = currentWindow();

  // The parts of the expanded entry's text (empty for images, and while
  // nothing is expanded).
  const parts = computed(() => {
    const entry = app.widget.expandedEntry;
    if (!entry || entry.kind !== "Text") {
      return [];
    }
    return processBytes(entry.entry as number[]);
  });

  return (
    <If
      when={
        app.widget.expandedEntry !== null &&
        app.widget.expandedEntrySource === win.id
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
        {/* the header: the title, the timestamp + swatches, the close button */}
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
            <Text style={{ fontSize: 18, fontWeight: "600" }}>
              Clipboard item
            </Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: 8,
                rowGap: 4,
                paddingTop: 4,
              }}
              class="text-sm text-slate-600"
            >
              <Text>
                Added: {formatDate(app.widget.expandedEntry?.timestamp)}
              </Text>
              <TagSwatches
                itemKind="clipboard"
                itemId={() => app.widget.expandedEntry?.id ?? ""}
              />
            </View>
          </View>
          <FabButton
            icon="close"
            tooltip="Close"
            onPress={() => (app.widget.expandedEntry = null)}
            accessibilityLabel="Close expanded clipboard item"
          />
        </View>

        {/* the content */}
        <Scroll
          style={{
            flex: 1,
            minHeight: 0,
            paddingHorizontal: 16,
            paddingVertical: 16,
          }}
        >
          <If when={app.widget.expandedEntry?.kind === "Text"}>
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
          </If>
          <If when={app.widget.expandedEntry?.kind === "Image"}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                justifyContent: "center",
                minHeight: "100%",
              }}
            >
              <Image
                src={`data:image/png;base64,${app.widget.expandedEntry?.entry}`}
                style={{ maxWidth: "100%", objectFit: "contain" }}
                accessibilityLabel="Expanded clipboard image"
              />
            </View>
          </If>
        </Scroll>
      </View>
    </If>
  );
}
