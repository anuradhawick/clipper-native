// The search field: the rounded box with the transparent Input and the
// clear button, focused when it opens (the field mounts on the flip). The
// nav bar's and the manager pages' header wear it.
import { effect, View } from "nsh";
import { InputRef } from "nsh";
import { Input } from "nsh/base";
import { Hint } from "./hint";
import { HOVER_CLASS } from "./classes";
import { Icon } from "nsh-icon";
import { X } from "nsh-icon-lucide";

export interface SearchFieldProps {
  /** The query. */
  value: string;
  /** Sets the query. */
  onValue: (value: string) => void;
  /** The field's placeholder. */
  placeholder: string;
  /** The field's width in points. */
  width: number;
}

export function SearchField(props: SearchFieldProps) {
  let searchInput: InputRef | undefined;

  // The field is focused when it opens.
  effect(() => {
    searchInput?.focus();
  });

  return (
    <View
      class="mx-auto rounded-lg border border-solid bg-white/35 dark:bg-neutral-700/35"
      style={{
        width: props.width,
        height: 40,
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: 8,
        paddingRight: 4,
      }}
    >
      <Input
        value={props.value}
        onChange={(event) => props.onValue(event.value)}
        placeholder={props.placeholder}
        ref={(node: InputRef) => {
          searchInput = node;
        }}
        style={{ flex: 1, backgroundColor: "transparent", borderWidth: 0 }}
      />
      <View
        class={`cursor-pointer rounded-md p-1 ${HOVER_CLASS}`}
        tooltip={<Hint text="Clear search" />}
        onPress={() => props.onValue("")}
      >
        <Icon icon={X} size={24} />
      </View>
    </View>
  );
}
