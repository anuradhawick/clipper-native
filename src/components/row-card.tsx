// The row skeleton the clipboard, note and bookmark rows share: the
// fixed-height wrapper, the card, the footer row (the timestamp + the tag
// swatches, clear of the action columns), the content slot and the two
// action columns.
import { View } from "nsh";
import type { JSX } from "nsh";
import { CARD_BASE } from "./classes";

export interface RowCardProps {
  /** The virtualized row height. */
  height: number;
  /** The footer row's content (the timestamp + the tag swatches). */
  footer?: JSX.Element;
  /** The card's content. */
  children?: JSX.Element;
  /** The first action column. */
  leading?: JSX.Element;
  /** The second action column. */
  trailing?: JSX.Element;
}

export function RowCard(props: RowCardProps) {
  return (
    <View style={{ height: props.height, paddingBottom: 4, minWidth: 0 }}>
      <View
        class={`${CARD_BASE} relative m-1 mt-0 flex h-full min-w-0 overflow-hidden`}
      >
        {/* the footer: over the card's bottom, clear of the action columns */}
        <View
          class="text-xs text-slate-700 dark:text-slate-300"
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 108, // clear of the action buttons
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            overflow: "hidden",
            paddingHorizontal: 12,
          }}
        >
          {props.footer}
        </View>

        {/* the content */}
        <View class="mb-4 flex-1 min-h-0 overflow-hidden rounded-lg p-2">
          {props.children}
        </View>

        {/* the action columns */}
        <View class="mt-3 flex flex-row justify-end gap-1">
          <View class="flex w-[50px] flex-col items-center gap-2">
            {props.leading}
          </View>
          <View class="flex w-[50px] flex-col gap-2">{props.trailing}</View>
        </View>
      </View>
    </View>
  );
}
