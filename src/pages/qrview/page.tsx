// The QR viewer window — the code over
// the clipper-bg gradient, the clickable URL below it. The Rust `Qr` module
// generates the code's PNG (base64 data URI).
//
// The content lives in the shared `app.manager.qrUrl` signal: `Window.open` focuses
// the open window without re-rendering its closure, so the view reads the
// signal reactively and follows every request.
import { computed, Image, openUrl } from "nsh";
import { Text, View } from "nsh";
import { Qr } from "clipper-native";
import { app } from "../../state";
import { clipperBgStyle } from "../../utils/themes";

export function QrView() {
  // The QR's PNG payload, recomputed whenever the requested url changes.
  // The module call throws on an encoding failure (the URL is too long for a
  // QR); the toast channel reports it Rust-side, and the view keeps the
  // previous frame's content out of the way.
  const png = computed(() => {
    const url = app.manager.qrUrl;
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
            const url = app.manager.qrUrl;
            if (url) {
              void openUrl(url);
            }
          }}
        >
          {app.manager.qrUrl}
        </Text>
      </View>
    </View>
  );
}
