// The manager window's nav — five
// entries (clipboard, notes, bookmarks, tagged items, and Manage Tags pinned
// to the bottom). The clipboard entry carries a "-" badge while the watcher
// is paused. The entries wear the primary token class, not an inline style:
// token classes restyle live with setTheme, while an inline style on a
// startup-mounted view keeps the theme it was created with.
import { Text, View } from "nsh";
import { app, type ManagerPage } from "../../../state";
import { MaterialIcon } from "../../../components/material-icon";
import { Badge } from "../../../components/badge";
import { CARD_BASE } from "../../../components/classes";

interface NavEntry {
  icon: string;
  label: string;
  page: ManagerPage;
  /** The badge's text (the clipboard entry's paused watcher "-"). */
  badge?: () => string | undefined;
  /** Pinned to the bottom. */
  bottom?: boolean;
}

const ENTRIES: NavEntry[] = [
  {
    icon: "attach_file",
    label: "Clipboard",
    page: "clipboard",
    badge: () => (app.shared.running ? undefined : "-"),
  },
  { icon: "notes", label: "Notes", page: "notes" },
  { icon: "bookmark", label: "Bookmarks", page: "bookmarks" },
  { icon: "sell", label: "Tagged Items", page: "tagged-items" },
  { icon: "settings", label: "Manage Tags", page: "tags", bottom: true },
];

export function NavPane() {
  return (
    <View style={{ width: "20%", padding: 4, boxSizing: "border-box" }}>
      {/* the nav card */}
      <View
        class={`${CARD_BASE} relative`}
        style={{
          flexDirection: "column",
          height: "100%",
          boxSizing: "border-box",
        }}
      >
        <Each of={ENTRIES.filter((entry) => !entry.bottom)}>
          {(entry) => {
            const badge = entry().badge?.();
            return (
              <View
                class="m-1 flex cursor-pointer items-center gap-2 rounded-lg p-2 bg-primary"
                onPress={() => (app.manager.managerPage = entry().page)}
              >
                <View style={{ position: "relative" }}>
                  <MaterialIcon name={entry().icon} style={{ fontSize: 20 }} />
                  {badge !== undefined ? <Badge text={badge} /> : null}
                </View>
                <Text style={{ fontSize: 16 }}>{entry().label}</Text>
              </View>
            );
          }}
        </Each>
        {/* the spacer that pins the Manage Tags entry to the bottom */}
        <View style={{ flex: 1 }} />
        <Each of={ENTRIES.filter((entry) => entry.bottom)}>
          {(entry) => (
            <View
              class="m-1 flex cursor-pointer items-center gap-2 rounded-lg p-2 bg-primary"
              onPress={() => (app.manager.managerPage = entry().page)}
            >
              <MaterialIcon name={entry().icon} style={{ fontSize: 20 }} />
              <Text style={{ fontSize: 16 }}>{entry().label}</Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}
