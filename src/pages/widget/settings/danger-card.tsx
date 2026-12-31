// The danger zone card: the database path and the managed-files path, each
// with its inline delete confirmation.
import { signal, Text, View } from "nsh";
import { app, actions } from "../../../state";
import { CARD_CLASS, InlineConfirm, SettingRow } from "./parts";

export function DangerCard() {
  const promptedDBDelete = signal(false);
  const promptedFilesDelete = signal(false);
  // The paths are sync module calls, so they are read once per mount.
  const database = signal(actions.getDBPath());

  const deleteDB = (): void => {
    database.set("deleting...");
    promptedDBDelete.set(false);
    // Deletes the database file and quits the app.
    actions.deleteDB();
  };

  const deleteFiles = (): void => {
    promptedFilesDelete.set(false);
    actions.deleteAllFiles();
  };

  return (
    <View class={CARD_CLASS} style={{ flexDirection: "column", gap: 8 }}>
      <Text style={{ marginBottom: 4 }}>Danger Zone</Text>
      <SettingRow label={`Database path: ${database()}`}>
        <InlineConfirm
          prompted={promptedDBDelete}
          icon="delete"
          tooltip="Delete"
          onCancel={() => promptedDBDelete.set(false)}
          onProceed={deleteDB}
        />
      </SettingRow>
      <SettingRow
        label={`Clipper files path: ${app.shared.filesPath ?? "loading..."}`}
      >
        <InlineConfirm
          prompted={promptedFilesDelete}
          icon="delete"
          tooltip="Delete"
          onCancel={() => promptedFilesDelete.set(false)}
          onProceed={deleteFiles}
        />
      </SettingRow>
    </View>
  );
}
