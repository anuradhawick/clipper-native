// The actions facade: the app's one invoke surface, assembled from the domain
// modules. Components call `actions.*`; each domain lives in its own file.

import { hideWidget } from "../desktop";
import { clipboardActions } from "./clipboard";
import { noteActions } from "./notes";
import { bookmarkActions } from "./bookmarks";
import { tagActions } from "./tags";
import { fileActions } from "./files";
import { filterActions } from "./filters";
import { settingsActions } from "./settings";
import { windowActions } from "./windows";
import { uiActions } from "./ui";

export const actions = {
  ...clipboardActions,
  ...noteActions,
  ...bookmarkActions,
  ...tagActions,
  ...fileActions,
  ...filterActions,
  ...settingsActions,
  ...windowActions,
  ...uiActions,
  hideWindow: hideWidget,
};
