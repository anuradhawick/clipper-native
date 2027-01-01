// The expanded bookmark — a
// fixed fullscreen overlay over the window; the close button is the way
// out, as in the note/clipboard expanded views. The window's view state
// (`win`) is a prop: the dialog reads this window's own expanded bookmark.
import { Text, View, Image, openUrl } from "nsh";
import type { WindowView } from "../../../state";
import { TagSwatches } from "../../../components/tag-swatches";
import { ExpandedView } from "../../../components/expanded-view";
import { formatDate } from "../../../utils/format";
import { imageSrc } from "../../../utils/images";

export interface BookmarkItemDialogProps {
  /** The window's view state (this dialog's own window). */
  win: WindowView;
}

export function BookmarkItemDialog(props: BookmarkItemDialogProps) {
  const win = props.win;
  return (
    <If when={win.expandedBookmark !== null}>
      <ExpandedView
        title="Bookmark"
        accessibilityLabel="Close expanded bookmark"
        onClose={() => (win.expandedBookmark = null)}
        meta={
          <>
            <Text>Added: {formatDate(win.expandedBookmark?.timestamp)}</Text>
            <TagSwatches
              itemKind="bookmark"
              itemId={() => win.expandedBookmark?.id ?? ""}
            />
          </>
        }
      >
        <View style={{ flexDirection: "column", gap: 16 }}>
          <Text
            class="font-mono cursor-pointer italic underline"
            onPress={() => {
              const url = win.expandedBookmark?.url;
              if (url) {
                void openUrl(url);
              }
            }}
          >
            {win.expandedBookmark?.url}
          </Text>

          <If when={(win.expandedBookmark?.image?.length ?? 0) > 0}>
            <View style={{ alignItems: "center" }}>
              <Image
                src={imageSrc(win.expandedBookmark?.image ?? null)}
                style={{ maxWidth: "100%", objectFit: "contain" }}
                accessibilityLabel="Expanded bookmark preview"
              />
            </View>
          </If>

          <Text class="text-sm text-slate-800" style={{ lineHeight: 24 }}>
            {win.expandedBookmark?.text}
          </Text>
        </View>
      </ExpandedView>
    </If>
  );
}
