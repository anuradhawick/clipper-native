// The flat text button (the dialogs' Cancel /
// Proceed / Save): a neutral that reads the same in both schemes, like the
// rest of the app's fixed-color surfaces.
import { View } from "nsh";
import type { JSX, ViewStyle } from "nsh";

export interface TextButtonProps {
  onPress?: () => void;
  disabled?: boolean;
  class?: string;
  style?: ViewStyle;
  children?: JSX.Element;
}

export function TextButton(props: TextButtonProps) {
  return (
    <View
      class={`cursor-pointer rounded-md px-4 py-2 flex items-center justify-center hover:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:active:bg-white/15 ${
        props.disabled ? "opacity-50 cursor-default" : ""
      } ${props.class ?? ""}`}
      style={
        props.disabled ? { ...props.style, cursor: "default" } : props.style
      }
      onPress={props.disabled ? undefined : props.onPress}
    >
      {props.children}
    </View>
  );
}
