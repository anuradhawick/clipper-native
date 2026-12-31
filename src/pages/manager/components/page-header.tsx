// The manager pages' header: the search toggle, the centered title (or the
// search field) and the page's action FABs — one component serves the
// clipboard, notes, bookmarks and tagged-items pages.
//
// The header is a three-column grid (the widget nav bar's pattern): actions
// left, the title or the 600px search field centered, actions right.
import { effect } from "nsh";
import type { JSX, InputRef } from "nsh";
import { Text, View } from "nsh";
import { Input } from "nsh/base";
import { FabButton } from "../../../components/fab";
import { Hint } from "../../../components/hint";
import { MaterialIcon } from "../../../components/material-icon";
import { CARD_BASE } from "../../../components/classes";

export interface PageHeaderProps {
  /** The centered title while the search is hidden. */
  title: string;
  /** The search field's placeholder ("Search clipboard", …). */
  placeholder: string;
  /** Whether the search field shows (the page's local signal). */
  showSearch: () => boolean;
  /** The search query (the page's local signal). */
  searchQuery: () => string;
  /** Sets the search query (the page's setter). */
  onSearchQuery: (value: string) => void;
  /** Toggles the search field (the page's toggle: it also clears the query
   * when hiding). */
  onToggleSearch: () => void;
  /** The right-side action FABs. */
  actions?: JSX.Element;
}

export function PageHeader(props: PageHeaderProps) {
  let searchInput: InputRef | undefined;

  // The search field is focused when it opens.
  effect(() => {
    if (props.showSearch()) {
      searchInput?.focus();
    }
  });

  return (
    <View
      class={`${CARD_BASE} m-1 grid grid-cols-[auto_1fr_auto] items-center gap-2 p-1`}
    >
      <FabButton
        icon={props.showSearch() ? "search_off" : "search"}
        tooltip="Toggle search bar"
        onPress={props.onToggleSearch}
      />

      {/* the title, or the search field */}
      <View class="min-w-0 text-center">
        <If
          when={props.showSearch()}
          else={
            <Text style={{ fontSize: 18, fontWeight: "700" }}>
              {props.title}
            </Text>
          }
        >
          <View
            class="mx-auto w-[600px] rounded-lg border border-solid bg-white/35 dark:bg-neutral-700/35"
            style={{
              height: 40,
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 8,
              paddingRight: 4,
            }}
          >
            <Input
              value={props.searchQuery()}
              onChange={(event) => props.onSearchQuery(event.value)}
              placeholder={props.placeholder}
              ref={(node: InputRef) => {
                searchInput = node;
              }}
              style={{
                flex: 1,
                backgroundColor: "transparent",
                borderWidth: 0,
              }}
            />
            <View
              class="cursor-pointer rounded-md p-1 hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15"
              tooltip={<Hint text="Clear search" />}
              onPress={() => props.onSearchQuery("")}
            >
              <MaterialIcon name="close" />
            </View>
          </View>
        </If>
      </View>

      {/* the page's action FABs */}
      <View class="flex flex-row items-center justify-end gap-1">
        {props.actions}
      </View>
    </View>
  );
}
