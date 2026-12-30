// The confirmation dialog and the toast dismissal.

import { dismissToast } from "../toasts";
import { ui } from "../signals";
import type { ConfirmData } from "../types";

export const uiActions = {
  confirm(data: ConfirmData): void {
    ui.confirm.set(data);
  },

  closeConfirm(): void {
    ui.confirm.set(null);
  },

  dismissToast,
};