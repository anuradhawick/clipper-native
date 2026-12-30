// The Material Icons font's ligature glyphs.
// The woff2 import gives the font's family name (registered before the
// first frame); the icon's name is the ligature text, shaped with `liga` on.
import materialIcons from "../fonts/material-icons.woff2";
import { Text } from "nsh";
import type { TextStyle } from "nsh";

export interface MaterialIconProps {
  /** The icon's name — the ligature the font substitutes (attach_file, notes, …). */
  name: string;
  /** Tailwind classes for the glyph (text-lg, block, …). */
  class?: string;
  /** Inline style over the classes. */
  style?: TextStyle;
}

export function MaterialIcon(props: MaterialIconProps) {
  return (
    <Text
      class={props.class}
      style={{
        fontFamily: materialIcons,
        fontFeatureSettings: '"liga" on',
        fontWeight: "400",
        fontStyle: "normal",
        letterSpacing: 0,
        textTransform: "none",
        ...props.style,
      }}
    >
      {props.name}
    </Text>
  );
}
