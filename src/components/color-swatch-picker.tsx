// The tag color's dot picker: one dot per palette color, the picked one
// ringed. The tag dialog, the tags page and the tagged-items filter wear
// it.
import { View } from "nsh";
import { TAG_COLORS } from "../state";
import { TAG_SWATCH_RGB } from "./tag-swatches";
import { Hint } from "./hint";

export interface ColorSwatchPickerProps {
  /** Whether a color is picked (the caller's selection state). */
  selected: (value: string) => boolean;
  /** Picks a color. */
  onPick: (value: string) => void;
}

export function ColorSwatchPicker(props: ColorSwatchPickerProps) {
  return (
    <Each of={TAG_COLORS}>
      {(color) => (
        <View
          tooltip={<Hint text={color().label} />}
          onPress={() => props.onPick(color().value)}
          accessibilityLabel={color().label}
          style={{
            width: 32,
            height: 32,
            borderRadius: 999,
            cursor: "pointer",
            borderWidth: 1,
            borderStyle: "solid",
            borderColor: "rgb(51 65 85 / 0.3)",
            boxShadow: props.selected(color().value)
              ? "0 0 0 2px rgb(15 23 42), 0 1px 2px 0 rgb(0 0 0 / 0.05)"
              : "0 1px 2px 0 rgb(0 0 0 / 0.05)",
            backgroundColor:
              TAG_SWATCH_RGB[color().value] ?? TAG_SWATCH_RGB.slate,
          }}
        />
      )}
    </Each>
  );
}
