// The expanded clipboard
// item: a fixed fullscreen overlay over the window — the close button is
// the way out. Shared by the widget and the manager windows; it renders
// only in the window whose row asked for it (`expandedEntrySource`).
import { computed, Image } from "nsh";
import type { ClipboardEventJson } from "clipper-native";
import { Text, View } from "nsh";
import { currentWindow } from "nsh/desktop";
import { app } from "../state";
import { TagSwatches } from "./tag-swatches";
import { ExpandedView } from "./expanded-view";
import { UrlParts } from "./url-parts";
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
    return processBytes(entry.entry as Uint8Array);
  });

  return (
    <If
      when={
        app.widget.expandedEntry !== null &&
        app.widget.expandedEntrySource === win.id
      }
    >
      <ExpandedView
        title="Clipboard item"
        accessibilityLabel="Close expanded clipboard item"
        onClose={() => (app.widget.expandedEntry = null)}
        meta={
          <>
            <Text>
              Added: {formatDate(app.widget.expandedEntry?.timestamp)}
            </Text>
            <TagSwatches
              itemKind="clipboard"
              itemId={() => app.widget.expandedEntry?.id ?? ""}
            />
          </>
        }
      >
        <If when={app.widget.expandedEntry?.kind === "Text"}>
          <Text class="font-mono" style={{ fontSize: 14, lineHeight: 24 }}>
            <UrlParts parts={parts} />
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
      </ExpandedView>
    </If>
  );
}
