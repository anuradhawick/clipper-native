// The clipboard filters card: the draft input and the add button, the error
// line, and the filter rows (or the empty hint). Matching clipboard entries
// are ignored when they match one of these regular expressions.
import { signal, Text, View } from "nsh";
import type { FilterItem } from "clipper-native";
import { Input } from "nsh/base";
import { app, actions } from "../../../state";
import type { WindowView } from "../../../state";
import { FabButton } from "../../../components/fab";
import { Icon } from "nsh-icon";
import { BroomSparkles, Plus, X } from "nsh-icon-lucide";
import { Hint } from "../../../components/hint";
import { CARD_CLASS } from "./parts";

export interface FiltersCardProps {
  /** The window's view state (this card's own window). */
  win: WindowView;
}

export function FiltersCard(props: FiltersCardProps) {
  const win = props.win;
  const filterDraft = signal("");
  const filterError = signal("");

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

  return (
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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <FabButton
              icon={BroomSparkles}
              tooltip="Clear all filters"
              accessibilityLabel="Clear all clipboard filters"
              onPress={() =>
                (win.confirm = {
                  title: "Clear Clipboard Filters",
                  message:
                    "Are you sure you want to clear all clipboard filters?",
                  onConfirm: () => actions.clearClipboardFilters(),
                })
              }
            />
          </View>
        </If>
      </View>
      <Text style={{ fontSize: 14, opacity: 0.75 }}>
        Matching clipboard entries will be ignored when they match one of these
        regular expressions.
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
          icon={Plus}
          tooltip="Add clipboard filter"
          accessibilityLabel="Add clipboard filter"
          onPress={addClipboardFilter}
        />
      </View>

      <If when={filterError()}>
        <Text style={{ fontSize: 14, color: "#f87171" }}>{filterError()}</Text>
      </If>

      <View style={{ flexDirection: "column", gap: 8 }}>
        <If
          when={app.shared.filters.length === 0}
          else={
            <View style={{ flexDirection: "column", gap: 8 }}>
              <Each
                of={app.shared.filters}
                key={(filter: FilterItem) => filter.id}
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
                      onPress={() => actions.deleteClipboardFilter(filter().id)}
                    >
                      <Icon icon={X} size={24} />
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
