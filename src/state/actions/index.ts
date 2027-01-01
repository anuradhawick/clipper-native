// The actions facade: the app's one invoke surface, assembled from the domain
// modules. Components call `actions.*`; the data domains (the clipboard, the
// notes, the bookmarks, the tags, the files, the filters) live in `data.ts`,
// the settings in `settings.ts`, the auxiliary windows in `windows.tsx`.

import { hideWidget } from "../desktop";
import { dismissToast } from "../toasts";
import { dataActions } from "./data";
import { settingsActions } from "./settings";
import { windowActions } from "./windows";

export const actions = {
  ...dataActions,
  ...settingsActions,
  ...windowActions,
  dismissToast,
  hideWindow: hideWidget,
};
