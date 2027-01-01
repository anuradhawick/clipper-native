// The QR viewer window — the code over
// the clipper-bg gradient, the clickable URL below it. The Rust `Qr` module
// generates the code's PNG (base64 data URI).
//
// The QR window is the manager's: its window action resolves the manager's
// view state (`app.manager`) and passes it as the `win` prop, and the view
// reads `win.qrUrl` reactively — `Window.open` focuses the open window
// without re-rendering its closure, so the QR follows every request.
import { computed, Image, openUrl } from "nsh";
import { Text, View } from "nsh";
import { Qr } from "clipper-native";
import type { WindowView } from "../../state";
import { clipperBgStyle } from "../../utils/themes";

export interface QrViewProps {
  /** The window whose `qrUrl` this viewer shows (the manager's). */
  win: WindowView;
}

export function QrView(props: QrViewProps) {
  const win = props.win;

  // The QR's PNG payload, recomputed whenever the requested url changes.
  // The module call throws on an encoding failure (the URL is too long for a
  // QR); the toast channel reports it Rust-side, and the view keeps the
  // previous frame's content out of the way.
  const png = computed(() => {
    const url = win.qrUrl;
    if (!url) {
      return "";
    }
    try {
      return Qr.pngBase64(url);
    } catch (error) {
      console.error("QR generation failed:", error);
      return "";
    }
  });

  return (
    <View
      class="text-foreground"
      style={{
        width: "100%",
        height: "100%",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        ...clipperBgStyle(),
      }}
    >
      <Image
        src={png() ? `data:image/png;base64,${png()}` : ""}
        style={{ width: 400, height: 400, objectFit: "contain" }}
        accessibilityLabel="QR code"
      />
      <View
        style={{
          maxWidth: "100%",
          overflow: "hidden",
          padding: 8,
          boxSizing: "border-box",
        }}
      >
        <Text
          class="cursor-pointer italic underline"
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
          onPress={() => {
            const url = win.qrUrl;
            if (url) {
              void openUrl(url);
            }
          }}
        >
          {win.qrUrl}
        </Text>
      </View>
    </View>
  );
}
