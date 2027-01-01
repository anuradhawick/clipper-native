// The text's parts as spans: the plain text flows, the URLs are links with
// the open-in-browser / QR menu. The rows and the expanded views render
// their parts through it.
import { Text, openUrl } from "nsh";
import { ContextMenu, MenuItem } from "nsh/base";
import { actions } from "../state";
import { Icon } from "nsh-icon";
import { ExternalLink, QrCode } from "nsh-icon-lucide";
import { MENU_ITEM_CLASS, POPUP_CLASS } from "./classes";
import { TextPart } from "../utils/text";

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
              <Icon icon={ExternalLink} size={24} />
              <Text>Open in browser</Text>
            </MenuItem>
            <MenuItem
              class={MENU_ITEM_CLASS}
              onSelect={() => actions.openQrViewer(part().content)}
            >
              <Icon icon={QrCode} size={24} />
              <Text>Show QR code</Text>
            </MenuItem>
          </ContextMenu>
        )
      }
    </Each>
  );
}
