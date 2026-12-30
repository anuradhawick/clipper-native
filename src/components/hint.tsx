// The hint bubble every
// element carries as its `tooltip` prop.
import { Tooltip } from "nsh/base";
import { Text } from "nsh";

export interface HintProps {
  /** The hint's text. */
  text: string;
  /** Show delay in ms. */
  delay?: number;
}

export function Hint(props: HintProps) {
  return (
    <Tooltip
      delay={props.delay ?? 500}
      class="rounded-md bg-neutral-800 px-2 py-1"
    >
      <Text class="text-xs text-white">{props.text}</Text>
    </Tooltip>
  );
}
