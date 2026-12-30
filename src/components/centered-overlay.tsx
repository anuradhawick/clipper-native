// A centered modal overlay: the app's dialogs (the tag dialog, the
// confirmation) must sit in the middle of the window, but nsh's `Dialog`
// anchors its popup at the window's top-left on the desktops (its `centered`
// knob is not surfaced), so these two use this overlay instead: a fixed
// layer over the window with a press-to-close backdrop and a centered card.
// The other modals (the expanded item views) are full-window views already.
import { View } from "nsh";
import type { JSX } from "nsh";

export interface CenteredOverlayProps {
  /** Whether the overlay is shown. */
  open: boolean;
  /** The backdrop's press. */
  onClose: () => void;
  /** The card's width in points; the card sizes to it. */
  width: number;
  /** The card's classes (the surface look). */
  class?: string;
  children?: JSX.Element;
}

export function CenteredOverlay(props: CenteredOverlayProps) {
  if (!props.open) {
    return null;
  }
  return (
    <View
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 100,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* the backdrop: its presses are close attempts; the card sits above
          it as a sibling, so presses on the card never reach it */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgb(0 0 0 / 0.4)",
        }}
        onPress={props.onClose}
      />
      <View
        class={`rounded-xl bg-white dark:bg-neutral-800 shadow-2xl flex flex-col gap-4 p-6 ${
          props.class ?? ""
        }`}
        style={{ width: props.width, position: "relative" }}
      >
        {props.children}
      </View>
    </View>
  );
}
