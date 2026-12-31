// The danger zone card: the database path and the managed-files path, each
// behind the app-wide confirmation dialog (the one every destructive action
// goes through).
import { signal, Text, View } from "nsh";
import { currentWindow } from "nsh/desktop";
import { app, actions } from "../../../state";
import { FabButton } from "../../../components/fab";
import { CARD_CLASS, SettingRow } from "./parts";

export function DangerCard() {
  const win = currentWindow();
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
      <SettingRow label={`Database path: ${database()}`}>
        <FabButton
          icon="delete"
          tooltip="Delete"
          accessibilityLabel="Delete database"
          onPress={() =>
            actions.confirm(win.id, {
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
      >
        <FabButton
          icon="delete"
          tooltip="Delete"
          accessibilityLabel="Delete clipper files"
          onPress={() =>
            actions.confirm(win.id, {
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
