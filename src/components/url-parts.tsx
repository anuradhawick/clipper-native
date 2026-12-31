// The text's parts as spans: the plain text flows, the URLs are links with
// the open-in-browser / QR menu. The rows and the expanded views render
// their parts through it.
import { Text, openUrl } from "nsh";
import { ContextMenu, MenuItem } from "nsh/base";
import { actions } from "../state";
import { MaterialIcon } from "./material-icon";
import { MENU_ITEM_CLASS, POPUP_CLASS } from "./classes";
import type { TextPart } from "../utils/text";

export interface UrlPartsProps {
  /** The text's parts (plain text + URL spans), as Each sees them. */
  parts: () => TextPart[];
}

export function UrlParts(props: UrlPartsProps) {
  return (
    <Each of={props.parts()} key="index">
      {(part) =>
        part().type === "text" ? (
          <Text>{part().content}</Text>
        ) : (
          <ContextMenu
            popupClass={POPUP_CLASS}
            trigger={
              <Text
                class="cursor-pointer italic underline"
                onPress={() => void openUrl(part().content)}
              >
                {part().content}
              </Text>
            }
          >
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => void openUrl(part().content)}
            >
              <MaterialIcon name="open_in_new" />
              <Text>Open in browser</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.openQrViewer(part().content)}
            >
              <MaterialIcon name="qr_code" />
              <Text>Show QR code</Text>
            </MenuItem>
          </ContextMenu>
        )
      }
    </Each>
  );
}
