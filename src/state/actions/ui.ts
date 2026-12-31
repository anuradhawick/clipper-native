// The confirmation dialog and the toast dismissal.

import { dismissToast } from "../toasts";
import { windowStateOf } from "../signals";
import { ConfirmData } from "../types";

export const uiActions = {
  confirm(winId: string, data: ConfirmData): void {
    windowStateOf(winId).confirm = data;
  },

  closeConfirm(winId: string): void {
    windowStateOf(winId).confirm = null;
  },

  dismissToast,
};
