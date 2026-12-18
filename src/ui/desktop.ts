import { drawIcon } from "./icon.ts";

export interface DesktopActions {
  add(): void;
  showAll(): void;
  closeAll(): void;
  toggleConsole(): void;
  consoleVisible(): boolean;
  modernOn(): boolean;
  setModern(on: boolean): void;
  restoreOn(): boolean;
  setRestore(on: boolean): void;
}

// Mac-App: Dock-Icon und Anwendungsmenü über die Desktop-Capability.
// Nur im installierten App-Fenster vorhanden; sonst passiert nichts. Der Fenstertitel ist der Seitentitel "Clocks".
// Erkenntnisse aus Grids: kein Cmd+Q/Quit-Eintrag, die editMenu-Rolle bleibt (sonst gehen Cmd+C/V/X nicht).
export async function setupDesktop(actions: DesktopActions): Promise<{ refreshMenu(): void } | null> {
  if (typeof claude === "undefined") return null;
  let desktop: any = null;
  try {
    desktop = await claude.use("desktop");
  } catch {
    return null;
  }
  if (!desktop?.Menu) return null;

  try {
    await desktop.app?.dock?.setIcon(drawIcon(256));
  } catch (e) {
    console.warn("Dock icon not set", e);
  }

  const template = (): unknown[] => [
    { role: "editMenu" },
    {
      label: "Clocks",
      submenu: [
        { label: "New Clock", accelerator: "CmdOrCtrl+N", click: () => actions.add() },
        { label: "Show All Clocks", click: () => actions.showAll() },
        { label: "Close All Clocks", click: () => actions.closeAll() },
        { type: "separator" },
        {
          label: "Console",
          type: "checkbox",
          checked: actions.consoleVisible(),
          accelerator: "CmdOrCtrl+J",
          click: () => {
            actions.toggleConsole();
            refresh();
          },
        },
        {
          label: "Modern Look",
          type: "checkbox",
          checked: actions.modernOn(),
          click: () => actions.setModern(!actions.modernOn()),
        },
        {
          label: "Restore Clocks on Start",
          type: "checkbox",
          checked: actions.restoreOn(),
          click: () => {
            actions.setRestore(!actions.restoreOn());
            refresh();
          },
        },
      ],
    },
  ];

  const refresh = (): void => {
    desktop.Menu.setApplicationMenu(template()).catch((e: unknown) => console.warn("Menu not set", e));
  };
  refresh();
  return { refreshMenu: refresh };
}
