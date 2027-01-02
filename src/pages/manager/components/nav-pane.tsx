// The manager window's nav — six
// entries (clipboard, notes, files, bookmarks, tagged items, and Manage
// Tags pinned to the bottom). The clipboard entry carries a "-" badge while
// the watcher is paused. The entries are the engine's Button: it owns the
// press, the keyboard activation and the role for screen readers, and leaves
// the look to the app — the primary token class, not an inline style,
// because token classes restyle live with setTheme while an inline style on
// a startup-mounted view keeps the theme it was created with.
//
// The window's view state (`win`) is a prop: the entries route this window's
// pages.
import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { app, type ManagerPage } from "../../../state";
import type { WindowView } from "../../../state";
import { Badge } from "../../../components/badge";
import { CARD_BASE } from "../../../components/classes";
import { Icon } from "nsh-icon";
import {
  Bookmark,
  Folder,
  Paperclip,
  Settings,
  StickyNote,
  Tag,
} from "nsh-icon-lucide";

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
    icon: Paperclip,
    label: "Clipboard",
    page: "clipboard",
    badge: () => (app.shared.running ? undefined : "-"),
  },
  { icon: StickyNote, label: "Notes", page: "notes" },
  { icon: Folder, label: "Files", page: "files" },
  { icon: Bookmark, label: "Bookmarks", page: "bookmarks" },
  { icon: Tag, label: "Tagged Items", page: "tagged-items" },
  { icon: Settings, label: "Manage Tags", page: "tags", bottom: true },
];

// One nav entry: the press belongs to the engine's Button, the look to the
// class — the same hover/active opacity the app's other pressable surfaces
// wear. The icon wears its badge at its corner, in a relative box.
function NavEntryButton(props: { win: WindowView; entry: NavEntry }) {
  const win = props.win;
  const entry = props.entry;
  const badge = entry.badge?.();

  return (
    <Button
      class="m-1 flex cursor-pointer items-center gap-2 rounded-lg p-2 bg-primary"
      hoverStyle={{ opacity: 0.8 }}
      activeStyle={{ opacity: 0.6 }}
      onPress={() => (win.page = entry.page)}
    >
      <View style={{ position: "relative" }}>
        <Icon icon={entry.icon} size={20} />
        {badge !== undefined ? <Badge text={badge} /> : null}
      </View>
      <Text style={{ fontSize: 16 }}>{entry.label}</Text>
    </Button>
  );
}

export interface NavPaneProps {
  /** The window's view state (this nav pane's own window). */
  win: WindowView;
}

export function NavPane(props: NavPaneProps) {
  const win = props.win;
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
          {(entry) => <NavEntryButton win={win} entry={entry()} />}
        </Each>
        {/* the spacer that pins the Manage Tags entry to the bottom */}
        <View style={{ flex: 1 }} />
        <Each of={ENTRIES.filter((entry) => entry.bottom)}>
          {(entry) => <NavEntryButton win={win} entry={entry()} />}
        </Each>
      </View>
    </View>
  );
}
