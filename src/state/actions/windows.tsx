// The auxiliary windows: the manager and the QR viewer.

import { Window } from "nsh/desktop";
import { ManagerShell } from "../../pages/manager/shell";
import { QrView } from "../../pages/qrview/page";
import { app } from "../app";

export const windowActions = {
  /** Opens the manager window; the widget stays visible alongside it. */
  openManagerWindow(): void {
    Window.open(() => <ManagerShell />, {
      id: "manager",
      title: "Clipper Manager",
      defaultSize: { width: 1024, height: 768 },
      minSize: { width: 1024, height: 768 },
      resizable: true,
      defaultPosition: "center",
    });
  },

  /** The QR viewer window: one window per id — re-opening focuses it, and
   * the view reads the manager's `qrUrl` reactively (the window action
   * resolves the manager's view state and passes it as the `win` prop), so
   * the QR follows the latest request. */
  openQrViewer(url: string): void {
    app.manager.qrUrl = url;
    Window.open(() => <QrView win={app.manager} />, {
      id: "qrview",
      title: "Clipper QR Viewer",
      defaultSize: { width: 500, height: 500 },
      minSize: { width: 500, height: 500 },
      maxSize: { width: 500, height: 500 },
      resizable: false,
      level: "floating",
      workspaces: "all",
      defaultPosition: "center",
    });
  },
};
