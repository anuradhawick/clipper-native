// The expanded bookmark — a
// fixed fullscreen overlay over the window; the close button is the way
// out, as in the note/clipboard expanded views.
import { Text, View, Image, openUrl } from "nsh";
import { app } from "../../../state";
import { TagSwatches } from "../../../components/tag-swatches";
import { ExpandedView } from "../../../components/expanded-view";
import { formatDate } from "../../../utils/format";
import { bookmarkImageSrc } from "./row";

export function BookmarkItemDialog() {
  return (
    <If when={app.manager.expandedBookmark !== null}>
      <ExpandedView
        title="Bookmark"
        accessibilityLabel="Close expanded bookmark"
        onClose={() => (app.manager.expandedBookmark = null)}
        meta={
          <>
            <Text>
              Added: {formatDate(app.manager.expandedBookmark?.timestamp)}
            </Text>
            <TagSwatches
              itemKind="bookmark"
              itemId={() => app.manager.expandedBookmark?.id ?? ""}
            />
          </>
        }
      >
        <View style={{ flexDirection: "column", gap: 16 }}>
          <Text
            class="font-mono cursor-pointer italic underline"
            onPress={() => {
              const url = app.manager.expandedBookmark?.url;
              if (url) {
                void openUrl(url);
              }
            }}
          >
            {app.manager.expandedBookmark?.url}
          </Text>

          <If when={(app.manager.expandedBookmark?.image?.length ?? 0) > 0}>
            <View style={{ alignItems: "center" }}>
              <Image
                src={bookmarkImageSrc(
                  app.manager.expandedBookmark?.image ?? null,
                )}
                style={{ maxWidth: "100%", objectFit: "contain" }}
                accessibilityLabel="Expanded bookmark preview"
              />
            </View>
          </If>

          <Text class="text-sm text-slate-800" style={{ lineHeight: 24 }}>
            {app.manager.expandedBookmark?.text}
          </Text>
        </View>
      </ExpandedView>
    </If>
  );
}
