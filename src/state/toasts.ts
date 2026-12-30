// The error toasts: mount on the backend_error event, dismiss on a timer.

import { app } from "./signals";

const toastTimers = new Map<string, ReturnType<typeof setTimeout>>();

const dismissToast = (id: string): void => {
  const timer = toastTimers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    toastTimers.delete(id);
  }
  app.shared.toasts = app.shared.toasts.filter((toast) => toast.id !== id);
};

/** Mounts an error toast; an identical one while one is up is dropped. DB
 * errors stay essentially forever, the rest for 7s. */
const showError = (payload: { code?: string; message?: string }): void => {
  const title = payload.code || "Backend Error";
  const message = payload.message || "An unexpected backend error occurred.";
  const timeOut = payload.code === "DBERROR" ? 9999999 : 7000;
  if (
    app.shared.toasts.some(
      (toast) => toast.title === title && toast.message === message,
    )
  ) {
    return;
  }
  const id = crypto.randomUUID();
  app.shared.toasts = [...app.shared.toasts, { id, title, message }];
  toastTimers.set(
    id,
    setTimeout(() => dismissToast(id), timeOut),
  );
};

export { dismissToast, showError };
