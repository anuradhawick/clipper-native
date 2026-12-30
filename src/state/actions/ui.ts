// The confirmation dialog and the toast dismissal.

import { dismissToast } from "../toasts";
import { app } from "../signals";
import type { ConfirmData } from "../types";

export const uiActions = {
  confirm(data: ConfirmData): void {
    app.shared.confirm = data;
  },

  closeConfirm(): void {
    app.shared.confirm = null;
  },

  dismissToast,
};
