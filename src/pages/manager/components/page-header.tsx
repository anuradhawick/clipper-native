// The manager pages' header: the search toggle, the centered title (or the
// search field) and the page's action FABs — one component serves the
// clipboard, notes, bookmarks and tagged-items pages.
//
// The header is a three-column grid (the widget nav bar's pattern): actions
// left, the title or the 600px search field centered, actions right.
import { JSX } from "nsh";
import { Text, View } from "nsh";
import { FabButton } from "../../../components/fab";
import { Search, SearchX } from "nsh-icon-lucide";
import { SearchField } from "../../../components/search-field";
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
  return (
    <View
      class={`${CARD_BASE} m-1 grid grid-cols-[auto_1fr_auto] items-center gap-2 p-1`}
    >
      <FabButton
        icon={props.showSearch() ? SearchX : Search}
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
          <SearchField
            value={props.searchQuery()}
            onValue={props.onSearchQuery}
            placeholder={props.placeholder}
            width={600}
          />
        </If>
      </View>

      {/* the page's action FABs */}
      <View class="flex flex-row items-center justify-end gap-1">
        {props.actions}
      </View>
    </View>
  );
}
