// The auxiliary windows: the manager and the QR viewer.

import { Window } from "nsh/desktop";
import { ManagerShell } from "../../pages/manager/shell";
import { QrView } from "../../pages/qrview/page";
import { app } from "../app";
import { hideWidget } from "../desktop";

export const windowActions = {
  /** Opens the manager window and hides the widget — the old app's pairing:
   * the manager takes the stage, and the widget returns on the next press of
   * the global shortcut. Window.open focuses the already-open manager of the
   * same id, so the manager comes to the front whether it was open or not;
   * the widget hides after, so a refused open (off the desktops) leaves it
   * where it was. */
  openManagerWindow(): void {
    Window.open(() => <ManagerShell />, {
      id: "manager",
      title: "Clipper Manager",
      defaultSize: { width: 1024, height: 768 },
      minSize: { width: 1024, height: 768 },
      resizable: true,
      defaultPosition: "center",
    });
    hideWidget();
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
