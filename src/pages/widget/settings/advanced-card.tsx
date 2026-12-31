// The advanced settings card: the two history-size selects (one
// data-driven row), the autolaunch checkbox and the global-shortcut
// recorder.
//
// The shortcut recorder is nsh's native ShortcutInput (it owns the recording
// behavior: Escape stops it, Backspace clears), so the recorded shortcut is
// stored in the nsh/keymap spelling ("ctrl+alt+c"); the TSX side registers it
// through `GlobalShortcut.register` on every settings change, so the spelling
// is normalized where it enters state.
import { Text, View } from "nsh";
import { MouseEvent, PressEvent, ViewRef } from "nsh";
import { Select, Checkbox, ShortcutInput } from "nsh/base";
import { app } from "../../../state";
import { MaterialIcon } from "../../../components/material-icon";
import { Hint } from "../../../components/hint";
import {
  POPUP_CLASS_ACCENT,
  MENU_ITEM_CLASS_ACCENT,
} from "../../../components/classes";
import { CARD_CLASS, SettingRow, patchSettings } from "./parts";

const HISTORY_SIZES = [1000, 10000, 50000, 100000];

// The recorder's host node and the recording bookkeeping. The engine keeps
// the focus on the field when a non-focusable view is pressed, so a press
// is what ends the recording (Escape does too, and so does losing the
// window's focus).
let shortcutRecorder: ViewRef | null = null;
let recording = false;
// The field's origin in the press's own coordinates: one event's
// pagePosition minus its position is the pressed view's origin, the same
// space for every press, whatever space that is. The field's own onPress
// marks it; a press whose origin differs is off the field and ends the
// recording.
let fieldOrigin: { x: number; y: number } | null = null;

const originOf = (e: PressEvent | MouseEvent): { x: number; y: number } => ({
  x: e.pagePosition.x - e.position.x,
  y: e.pagePosition.y - e.position.y,
});

const stopRecording = (): void => {
  recording = false;
  shortcutRecorder?.blur();
};

// A press off the recorder ends its recording; a press on it does not. The
// page's wrapper view wears this.
export const pressOffRecorder = (e: PressEvent): void => {
  if (!recording) return;
  const origin = originOf(e);
  if (
    fieldOrigin === null ||
    Math.abs(origin.x - fieldOrigin.x) > 0.5 ||
    Math.abs(origin.y - fieldOrigin.y) > 0.5
  ) {
    stopRecording();
  }
};

export function AdvancedCard() {
  return (
    <View class={CARD_CLASS} style={{ flexDirection: "column", gap: 8 }}>
      <Text style={{ marginBottom: 4 }}>Advanced Settings</Text>
      {(
        [
          {
            label: "Number of clipboard events",
            value: app.shared.settings.clipboardHistorySize,
            onPick: (size: number) =>
              patchSettings({ clipboardHistorySize: size }),
          },
          {
            label: "Number of bookmark events",
            value: app.shared.settings.bookmarkHistorySize,
            onPick: (size: number) =>
              patchSettings({ bookmarkHistorySize: size }),
          },
        ] as const
      ).map((option) => (
        <SettingRow label={option.label}>
          <Select
            items={HISTORY_SIZES.map((size) => ({
              value: String(size),
              title: String(size),
            }))}
            value={String(option.value)}
            onChange={(event) => {
              if (event.value !== null) {
                option.onPick(Number(event.value));
              }
            }}
            accessibilityLabel={option.label}
            popupClass={POPUP_CLASS_ACCENT}
            itemClass={MENU_ITEM_CLASS_ACCENT}
            trigger={
              <View class="h-10 w-[220px] flex-row items-center justify-between rounded-lg border border-solid px-2 cursor-pointer">
                <Text>{String(option.value)}</Text>
                <MaterialIcon name="expand_more" style={{ fontSize: 20 }} />
              </View>
            }
          />
        </SettingRow>
      ))}
      <SettingRow label="Run on startup">
        <Checkbox
          checked={app.shared.settings.autolaunch}
          onChange={(event) => patchSettings({ autolaunch: event.checked })}
          accessibilityLabel="Run on startup"
          class="cursor-pointer"
          indicatorClass="group h-5 w-5 flex-row items-center justify-center rounded border-2 border-solid checked:border-primary checked:bg-primary"
          indicator={
            <MaterialIcon
              name="check"
              class="hidden text-primary-foreground group-checked:flex"
              style={{ fontSize: 16 }}
            />
          }
        />
      </SettingRow>
      <SettingRow label="Setup a global shortcut">
        {/* The wrapper draws the box so the clear button sits inside the
            field, the same as the nav bar's search field. */}
        <View
          class="h-10 w-[220px] flex-row items-center rounded-lg border border-solid focus-within:border-primary"
          style={{ paddingLeft: 8, paddingRight: 4 }}
        >
          <ShortcutInput
            class="flex-row items-center justify-center data-empty:opacity-60"
            style={{
              flex: 1,
              backgroundColor: "transparent",
              borderWidth: 0,
            }}
            placeholder="Record shortcut"
            accessibilityLabel="Global shortcut"
            value={app.shared.settings.globalShortcut ?? ""}
            onChange={(event) =>
              patchSettings({ globalShortcut: event.value || null })
            }
            onMouseEnter={(e: MouseEvent) => {
              // the hovered view's origin marks the field, so a press
              // elsewhere on the page can tell itself off the field
              fieldOrigin = originOf(e);
            }}
            onFocus={() => {
              recording = true;
            }}
            onBlur={() => {
              recording = false;
              fieldOrigin = null;
            }}
            ref={(node: ViewRef) => {
              shortcutRecorder = node;
            }}
          />
          <If
            when={
              app.shared.settings.globalShortcut !== null &&
              app.shared.settings.globalShortcut !== ""
            }
          >
            <View
              class="cursor-pointer rounded-md p-1 hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15"
              tooltip={<Hint text="Clear shortcut" />}
              accessibilityLabel="Clear"
              onPress={() => patchSettings({ globalShortcut: null })}
            >
              <MaterialIcon name="close" />
            </View>
          </If>
        </View>
      </SettingRow>
    </View>
  );
}
