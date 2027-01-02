// The danger zone card: the database path and the managed-files path, each
// behind the app-wide confirmation dialog (the one every destructive action
// goes through).
import { signal, Text, View } from "nsh";
import { app, actions } from "../../../state";
import type { WindowView } from "../../../state";
import { FabButton } from "../../../components/fab";
import { Trash } from "nsh-icon-lucide";
import { CARD_CLASS, SettingRow } from "./parts";

export interface DangerCardProps {
  /** The window's view state (this card's own window). */
  win: WindowView;
}

export function DangerCard(props: DangerCardProps) {
  const win = props.win;
  // The paths are sync module calls, so they are read once per mount.
  const database = signal(actions.getDBPath());

  const deleteDB = (): void => {
    database.set("deleting...");
    // Deletes the database file and quits the app.
    actions.deleteDB();
  };

  return (
    <View class={CARD_CLASS} style={{ flexDirection: "column", gap: 8 }}>
      <Text style={{ marginBottom: 4 }}>Danger Zone</Text>
      <SettingRow label={`Database path: ${database()}`} tooltip={database()}>
        <FabButton
          icon={Trash}
          tooltip="Delete"
          accessibilityLabel="Delete database"
          onPress={() =>
            (win.confirm = {
              title: "Delete Database",
              message:
                "Are you sure you want to delete the database file? The app will quit.",
              onConfirm: deleteDB,
            })
          }
        />
      </SettingRow>
      <SettingRow
        label={`Clipper files path: ${app.shared.filesPath ?? "loading..."}`}
        tooltip={app.shared.filesPath ?? undefined}
      >
        <FabButton
          icon={Trash}
          tooltip="Delete"
          accessibilityLabel="Delete clipper files"
          onPress={() =>
            (win.confirm = {
              title: "Delete Clipper Files",
              message: "Are you sure you want to delete all managed files?",
              onConfirm: () => actions.deleteAllFiles(),
            })
          }
        />
      </SettingRow>
    </View>
  );
}
