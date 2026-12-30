// The expanded bookmark — a
// fixed fullscreen overlay over the window; the close button is the way
// out, as in the note/clipboard expanded views.
import { openUrl } from "nsh";
import { Text, View, Scroll, Image } from "nsh";
import { ui } from "../../../state";
import { TagSwatches } from "../../../components/tag-swatches";
import { FabButton } from "../../../components/fab";
import { formatDate } from "../../../utils/format";
import { bookmarkImageSrc } from "./row";

export function BookmarkItemDialog() {
  return (
    <If when={ui.expandedBookmark() !== null}>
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
        {/* the header: the title, the time + swatches, the close button */}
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
            <Text style={{ fontSize: 18, fontWeight: "600" }}>Bookmark</Text>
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
              <Text>Added: {formatDate(ui.expandedBookmark()?.timestamp)}</Text>
              <TagSwatches
                itemKind="bookmark"
                itemId={() => ui.expandedBookmark()?.id ?? ""}
              />
            </View>
          </View>
          <FabButton
            icon="close"
            tooltip="Close"
            onPress={() => ui.expandedBookmark.set(null)}
            accessibilityLabel="Close expanded bookmark"
          />
        </View>

        {/* the content: the URL link, the favicon, the text */}
        <Scroll
          style={{ flex: 1, minHeight: 0, paddingHorizontal: 16, paddingVertical: 16 }}
        >
          <View style={{ flexDirection: "column", gap: 16 }}>
            <Text
              class="font-mono cursor-pointer italic underline"
              onPress={() => {
                const url = ui.expandedBookmark()?.url;
                if (url) {
                  void openUrl(url);
                }
              }}
            >
              {ui.expandedBookmark()?.url}
            </Text>

            <If
              when={(ui.expandedBookmark()?.image?.length ?? 0) > 0}
            >
              <View style={{ alignItems: "center" }}>
                <Image
                  src={bookmarkImageSrc(ui.expandedBookmark()?.image ?? null)}
                  style={{ maxWidth: "100%", objectFit: "contain" }}
                  accessibilityLabel="Expanded bookmark preview"
                />
              </View>
            </If>

            <Text
              class="text-sm text-slate-800"
              style={{ lineHeight: 24 }}
            >
              {ui.expandedBookmark()?.text}
            </Text>
          </View>
        </Scroll>
      </View>
    </If>
  );
}
