// The theme swatches, the lighting
// cards, the clipboard regex filters, the advanced settings (the history
// sizes, the autolaunch checkbox, the global shortcut recorder) and the
// danger zone.
//
// The shortcut recorder is nsh's native ShortcutInput (it owns the recording
// behavior: Escape stops it, Backspace clears), so the recorded shortcut is
// stored in the nsh/keymap spelling ("ctrl+alt+c"); the TSX side registers it
// through `GlobalShortcut.register` on every settings change, so the spelling
// is normalized where it enters state.
import { signal, Text, View, Scroll } from "nsh";
import type { MouseEvent, PressEvent, ViewRef } from "nsh";
import { Select, Checkbox, Input, ShortcutInput } from "nsh/base";
import {
  app,
  actions,
  type ClipboardFilter,
  type Settings,
} from "../../../state";
import {
  colors,
  inkOn,
  swatchStyle,
  clipperBgStyle,
  type ColorPreference,
  type LightingPreference,
} from "../../../utils/themes";
import { titleCase } from "../../../utils/format";
import { FabButton } from "../../../components/fab";
import { TextButton } from "../../../components/text-button";
import { MaterialIcon } from "../../../components/material-icon";
import { Hint } from "../../../components/hint";
import {
  POPUP_CLASS_ACCENT,
  MENU_ITEM_CLASS_ACCENT,
  CARD_BASE,
} from "../../../components/classes";

const HISTORY_SIZES = [100, 1000, 5000];

// The settings sections are the app's .wrapper cards.
const CARD_CLASS = `${CARD_BASE} m-1 mt-0 flex relative p-2`;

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

// A press off the recorder ends its recording; a press on it does not.
const pressOffRecorder = (e: PressEvent): void => {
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

export function SettingsPage() {
  const filterDraft = signal("");
  const filterError = signal("");
  const promptedFiltersDelete = signal(false);
  const promptedDBDelete = signal(false);
  const promptedFilesDelete = signal(false);
  // The paths are sync module calls, so they are read once per mount.
  const database = signal(actions.getDBPath());

  // nsh schedules re-renders for signal writes made inside an event handler;
  // a write from the settings_changed listener (a non-handler context) stores
  // the value but schedules nothing, so the theme mirrors are patched here —
  // while the handler runs — and the listener's own write lands silently.
  const changeColor = (color: ColorPreference): void => {
    app.shared.settings = { ...app.shared.settings, color };
    actions.updateSettings({ ...app.shared.settings, color });
  };

  const changeLighting = (lighting: LightingPreference): void => {
    app.shared.settings = { ...app.shared.settings, lighting };
    actions.updateSettings({ ...app.shared.settings, lighting });
  };

  // The mirror is patched while the handler runs, as the color and lighting
  // handlers do: the listener's own write lands silently, and a controlled
  // control (the selects' value, the checkbox, the shortcut field) reads the
  // mirror.
  const changeHistorySize = (size: number): void => {
    app.shared.settings = {
      ...app.shared.settings,
      clipboardHistorySize: size,
    };
    actions.updateSettings({
      ...app.shared.settings,
      clipboardHistorySize: size,
    });
  };

  const changeBookmarkHistorySize = (size: number): void => {
    app.shared.settings = { ...app.shared.settings, bookmarkHistorySize: size };
    actions.updateSettings({
      ...app.shared.settings,
      bookmarkHistorySize: size,
    });
  };

  const changeAutoLaunch = (checked: boolean): void => {
    app.shared.settings = { ...app.shared.settings, autolaunch: checked };
    actions.updateSettings({ ...app.shared.settings, autolaunch: checked });
  };

  const setShortcut = (value: string): void => {
    app.shared.settings = {
      ...app.shared.settings,
      globalShortcut: value || null,
    };
    actions.updateSettings({
      ...app.shared.settings,
      globalShortcut: value || null,
    });
  };

  const setClipboardFilterDraft = (value: string): void => {
    filterDraft.set(value);
    if (filterError()) {
      filterError.set("");
    }
  };

  const addClipboardFilter = (): void => {
    try {
      actions.createClipboardFilter(filterDraft());
      filterDraft.set("");
      filterError.set("");
    } catch (error) {
      filterError.set(getErrorMessage(error));
    }
  };

  const clearClipboardFilters = (): void => {
    promptedFiltersDelete.set(false);
    actions.clearClipboardFilters();
  };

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
    <Scroll
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        paddingTop: 4,
        paddingBottom: 8,
      }}
    >
      {/* a press anywhere off the recorder ends its recording */}
      <View
        style={{ flexDirection: "column" }}
        onPress={(e) => pressOffRecorder(e)}
      >
        {/* the theme selector */}
        <View class={CARD_CLASS} style={{ flexDirection: "column" }}>
          <Text style={{ marginBottom: 4 }}>Select Theme</Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              width: "100%",
              cursor: "pointer",
            }}
          >
            <Each of={colors}>
              {(color) => (
                <View
                  class={`w-[180px] h-[100px] rounded-lg flex flex-row overflow-hidden cursor-pointer ${
                    app.shared.selectedColor === color().name
                      ? "border-white border-2 border-solid"
                      : ""
                  }`}
                  tooltip={<Hint text={`${titleCase(color().name)} theme`} />}
                  onPress={() => changeColor(color().name)}
                >
                  <View
                    class="w-1/2 h-full flex items-center"
                    style={swatchStyle(color().name, "light")}
                  >
                    <MaterialIcon
                      name="light_mode"
                      class="block mx-auto scale-150"
                      style={{ color: inkOn(color().name, "light") }}
                    />
                  </View>
                  <View
                    class="w-1/2 h-full flex items-center"
                    style={swatchStyle(color().name, "dark")}
                  >
                    <MaterialIcon
                      name="dark_mode"
                      class="block mx-auto scale-150"
                      style={{ color: inkOn(color().name, "dark") }}
                    />
                  </View>
                </View>
              )}
            </Each>
          </View>
        </View>

        {/* the lighting selector */}
        <View class={CARD_CLASS} style={{ flexDirection: "column" }}>
          <Text style={{ marginBottom: 4 }}>Select Lighting</Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              width: "100%",
              gap: 4,
            }}
          >
            {(
              [
                { value: "light", tooltip: "Light theme", icon: "light_mode" },
                {
                  value: "system",
                  tooltip: "System default",
                  icon: "computer",
                },
                { value: "dark", tooltip: "Dark theme", icon: "dark_mode" },
              ] as const
            ).map((option) => (
              <View
                class={`h-[100px] rounded-lg flex flex-row overflow-hidden cursor-pointer ${
                  app.shared.settings.lighting === option.value
                    ? "border-white border-2 border-solid"
                    : ""
                }`}
                style={{
                  width: "30%",
                  ...clipperBgStyle(),
                }}
                tooltip={<Hint text={option.tooltip} />}
                onPress={() => changeLighting(option.value)}
              >
                <View class="w-full h-full flex items-center">
                  <MaterialIcon
                    name={option.icon}
                    class="block mx-auto scale-150"
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* the clipboard filters */}
        <View class={CARD_CLASS} style={{ flexDirection: "column", gap: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text style={{ marginBottom: 4 }}>Clipboard Filters</Text>
            <If when={app.shared.filters.length > 0}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <If
                  when={promptedFiltersDelete()}
                  else={
                    <FabButton
                      icon="delete_sweep"
                      tooltip="Clear all filters"
                      accessibilityLabel="Clear all clipboard filters"
                      onPress={() => promptedFiltersDelete.set(true)}
                    />
                  }
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Text>Are you sure?</Text>
                    <TextButton
                      style={{ width: 95 }}
                      onPress={() => promptedFiltersDelete.set(false)}
                    >
                      <Text style={{ fontSize: 14 }}>Cancel</Text>
                    </TextButton>
                    <TextButton
                      style={{ width: 95 }}
                      onPress={clearClipboardFilters}
                    >
                      <Text style={{ fontSize: 14, color: "#f87171" }}>
                        Proceed
                      </Text>
                    </TextButton>
                  </View>
                </If>
              </View>
            </If>
          </View>
          <Text style={{ fontSize: 14, opacity: 0.75 }}>
            Matching clipboard entries will be ignored when they match one of
            these regular expressions.
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: 8,
            }}
          >
            <View
              class="flex-1 rounded-lg border border-solid"
              style={{
                height: 40,
                justifyContent: "center",
                paddingHorizontal: 8,
              }}
            >
              <Input
                value={filterDraft()}
                onChange={(event) => setClipboardFilterDraft(event.value)}
                onSubmit={() => addClipboardFilter()}
                placeholder="^https://internal\\."
                style={{
                  flex: 1,
                  backgroundColor: "transparent",
                  borderWidth: 0,
                }}
              />
            </View>
            <FabButton
              icon="add"
              tooltip="Add clipboard filter"
              accessibilityLabel="Add clipboard filter"
              onPress={addClipboardFilter}
            />
          </View>

          <If when={filterError()}>
            <Text style={{ fontSize: 14, color: "#f87171" }}>
              {filterError()}
            </Text>
          </If>

          <View style={{ flexDirection: "column", gap: 8 }}>
            <If
              when={app.shared.filters.length === 0}
              else={
                <View style={{ flexDirection: "column", gap: 8 }}>
                  <Each
                    of={app.shared.filters}
                    key={(filter: ClipboardFilter) => filter.id}
                  >
                    {(filter) => (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderStyle: "solid",
                          borderColor: "rgb(255 255 255 / 0.1)",
                          backgroundColor: "rgb(255 255 255 / 0.05)",
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                        }}
                      >
                        <Text
                          class="flex-1 font-mono"
                          style={{ fontSize: 14, minWidth: 0 }}
                        >
                          {filter().filter_regex}
                        </Text>
                        <View
                          style={{ cursor: "pointer", padding: 4 }}
                          tooltip={<Hint text="Remove filter" />}
                          onPress={() =>
                            actions.deleteClipboardFilter(filter().id)
                          }
                        >
                          <MaterialIcon name="close" />
                        </View>
                      </View>
                    )}
                  </Each>
                </View>
              }
            >
              <View
                style={{
                  borderRadius: 8,
                  borderWidth: 1,
                  borderStyle: "dashed",
                  borderColor: "rgb(255 255 255 / 0.1)",
                  paddingHorizontal: 12,
                  paddingVertical: 16,
                  opacity: 0.7,
                }}
              >
                <Text style={{ fontSize: 14 }}>
                  No clipboard filters added yet.
                </Text>
              </View>
            </If>
          </View>
        </View>

        {/* the advanced settings */}
        <View class={CARD_CLASS} style={{ flexDirection: "column", gap: 8 }}>
          <Text style={{ marginBottom: 4 }}>Advanced Settings</Text>
          <SettingRow label="Number of clipboard events">
            <Select
              items={HISTORY_SIZES.map((size) => ({
                value: String(size),
                title: String(size),
              }))}
              value={String(app.shared.settings.clipboardHistorySize)}
              onChange={(event) => {
                if (event.value !== null) {
                  changeHistorySize(Number(event.value));
                }
              }}
              accessibilityLabel="Number of clipboard events"
              popupClass={POPUP_CLASS_ACCENT}
              itemClass={MENU_ITEM_CLASS_ACCENT}
              trigger={
                <View class="h-10 w-[220px] flex-row items-center justify-between rounded-lg border border-solid px-2 cursor-pointer">
                  <Text>
                    {String(app.shared.settings.clipboardHistorySize)}
                  </Text>
                  <MaterialIcon name="expand_more" style={{ fontSize: 20 }} />
                </View>
              }
            />
          </SettingRow>
          <SettingRow label="Number of bookmark events">
            <Select
              items={HISTORY_SIZES.map((size) => ({
                value: String(size),
                title: String(size),
              }))}
              value={String(app.shared.settings.bookmarkHistorySize)}
              onChange={(event) => {
                if (event.value !== null) {
                  changeBookmarkHistorySize(Number(event.value));
                }
              }}
              accessibilityLabel="Number of bookmark events"
              popupClass={POPUP_CLASS_ACCENT}
              itemClass={MENU_ITEM_CLASS_ACCENT}
              trigger={
                <View class="h-10 w-[220px] flex-row items-center justify-between rounded-lg border border-solid px-2 cursor-pointer">
                  <Text>{String(app.shared.settings.bookmarkHistorySize)}</Text>
                  <MaterialIcon name="expand_more" style={{ fontSize: 20 }} />
                </View>
              }
            />
          </SettingRow>
          <SettingRow label="Run on startup">
            <Checkbox
              checked={app.shared.settings.autolaunch}
              onChange={(event) => changeAutoLaunch(event.checked)}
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
                onChange={(event) => setShortcut(event.value)}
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
                  onPress={() => setShortcut("")}
                >
                  <MaterialIcon name="close" />
                </View>
              </If>
            </View>
          </SettingRow>
        </View>

        {/* the danger zone */}
        <View class={CARD_CLASS} style={{ flexDirection: "column", gap: 8 }}>
          <Text style={{ marginBottom: 4 }}>Danger Zone</Text>
          <SettingRow label={`Database path: ${database()}`}>
            <InlineConfirm
              prompted={promptedDBDelete}
              onCancel={() => promptedDBDelete.set(false)}
              onProceed={deleteDB}
            />
          </SettingRow>
          <SettingRow
            label={`Clipper files path: ${app.shared.filesPath ?? "loading..."}`}
          >
            <InlineConfirm
              prompted={promptedFilesDelete}
              onCancel={() => promptedFilesDelete.set(false)}
              onProceed={deleteFiles}
            />
          </SettingRow>
        </View>
      </View>
    </Scroll>
  );
}

// The error message from a failure.
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "Unable to save regex.";
}

// A settings row: the label on the leading edge, the control on the trailing
// one.
function SettingRow(props: {
  label: string;
  children?: import("nsh").JSX.Element;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Text>{props.label}</Text>
      {props.children}
    </View>
  );
}

// The danger zone's inline "Are you sure?" confirmation.
function InlineConfirm(props: {
  prompted: { (): boolean; set: (value: boolean) => void };
  onCancel: () => void;
  onProceed: () => void;
}) {
  return (
    <If
      when={props.prompted()}
      else={
        <FabButton
          icon="delete"
          tooltip="Delete"
          onPress={() => props.prompted.set(true)}
        />
      }
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Text>Are you sure?</Text>
        <TextButton style={{ width: 95 }} onPress={props.onCancel}>
          <Text style={{ fontSize: 14 }}>Cancel</Text>
        </TextButton>
        <TextButton style={{ width: 95 }} onPress={props.onProceed}>
          <Text style={{ fontSize: 14, color: "#f87171" }}>Proceed</Text>
        </TextButton>
      </View>
    </If>
  );
}
