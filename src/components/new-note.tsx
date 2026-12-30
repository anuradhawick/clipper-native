// The new-note form — the title block,
// the editor (controlled by the draft signal) and the Cancel / Save buttons.
//
// One copy serves both windows: the widget's and the manager's new-note
// differed only in where Cancel/Save navigate and the subtitle string, so
// both are props here.
//
// The whole form is one card.
import { linkedSignal, Text, View } from "nsh";
import { Editor } from "nsh/base";
import { ui, actions } from "../state";
import { FabButton } from "./fab";

export interface NewNoteProps {
  /** Whether this window is showing the new-note editor. */
  active: () => boolean;
  /** Where Cancel and the Save go once the note is saved or dropped. */
  onSaved: () => void;
  /** The subtitle under the title (the widget said "notes list", the
   * manager "manager list"). */
  subtitle: string;
}

export function NewNote(props: NewNoteProps) {
  // Every visit to the editor prefills it from the value the caller set:
  // the clipboard item's save button puts the entry text in `ui.newNoteEntry`
  // before switching the page. The linked signal re-seats whenever the editor
  // becomes active or the prefill changes — the sanctioned way to follow a
  // value (a signal written in an effect makes the graph run again from
  // inside a run).
  const draft = linkedSignal(() => {
    props.active();
    return ui.newNoteEntry();
  });

  const save = async (): Promise<void> => {
    // do not allow saving if the trimmed length is nil
    if (draft().trim().length === 0) {
      return;
    }
    // create note and go back to the notes list
    await actions.createNote(draft());
    props.onSaved();
  };

  return (
    <View
      class="rounded-lg border border-solid m-1 mt-0 flex bg-slate-50/30 shadow-lg relative p-3 pb-4"
      style={{ flexDirection: "column", gap: 12, minHeight: "100%" }}
    >
      <View style={{ flexDirection: "column" }}>
        <Text style={{ fontSize: 18, fontWeight: "700" }}>New Note</Text>
        <Text style={{ fontSize: 14, color: "rgb(51 65 85)" }}>
          {props.subtitle}
        </Text>
      </View>

      <View
        class="rounded-lg border border-dashed border-slate-400/70 bg-white/35"
        style={{
          flex: 1,
          minHeight: 160, // min-h-40
          paddingHorizontal: 16,
          paddingBottom: 12,
          paddingTop: 16,
        }}
      >
        <Editor
          value={draft()}
          onChange={(event) => draft.set(event.value)}
          placeholder="Start typing your note here..."
          autoFocus
          lineNumbers={false}
          softWrap
          activeLine={false}
          style={{ flex: 1, minWidth: 0, minHeight: 0 }}
        />
      </View>

      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
        <FabButton
          icon="close"
          tooltip="Cancel"
          tooltipDelay={1000}
          onPress={props.onSaved}
        />
        <FabButton
          icon="save"
          tooltip="Save note"
          tooltipDelay={1000}
          disabled={draft().trim().length === 0}
          onPress={() => void save()}
        />
      </View>
    </View>
  );
}
