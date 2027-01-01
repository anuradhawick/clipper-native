// The expanded clipboard
// item: a fixed fullscreen overlay over the window — the close button is
// the way out. Shared by the widget and the manager windows; each window
// shows only its own expanded entry (the row's window state is a prop).
import { computed, Image } from "nsh";
import { imageSrc } from "../utils/images";
import { Text, View } from "nsh";
import type { WindowView } from "../state";
import { TagSwatches } from "./tag-swatches";
import { ExpandedView } from "./expanded-view";
import { UrlParts } from "./url-parts";
import { processBytes } from "../utils/text";
import { formatDate } from "../utils/format";

export interface ClipboardItemDialogProps {
  /** The window's view state (this dialog's own window). */
  win: WindowView;
}

export function ClipboardItemDialog(props: ClipboardItemDialogProps) {
  const win = props.win;

  // The parts of the expanded entry's text (empty for images, and while
  // nothing is expanded).
  const parts = computed(() => {
    const entry = win.expandedEntry;
    if (!entry || entry.kind !== "text") {
      return [];
    }
    return processBytes(entry.entry);
  });

  return (
    <If when={win.expandedEntry !== null}>
      <ExpandedView
        title="Clipboard item"
        accessibilityLabel="Close expanded clipboard item"
        onClose={() => (win.expandedEntry = null)}
        meta={
          <>
            <Text>Added: {formatDate(win.expandedEntry?.timestamp)}</Text>
            <TagSwatches
              itemKind="clipboard"
              itemId={() => win.expandedEntry?.id ?? ""}
            />
          </>
        }
      >
        <If when={win.expandedEntry?.kind === "text"}>
          <Text class="font-mono" style={{ fontSize: 14, lineHeight: 24 }}>
            <UrlParts parts={parts} />
          </Text>
        </If>
        <If when={win.expandedEntry?.kind === "image"}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "center",
              minHeight: "100%",
            }}
          >
            <Image
              src={imageSrc(win.expandedEntry?.entry)}
              style={{ maxWidth: "100%", objectFit: "contain" }}
              accessibilityLabel="Expanded clipboard image"
            />
          </View>
        </If>
      </ExpandedView>
    </If>
  );
}
