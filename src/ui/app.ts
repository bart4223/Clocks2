import { ClocksManager } from "../core/manager.ts";
import { allTimeZones } from "../core/zones.ts";
import { emptyState, snapshotState, stateKey } from "../core/state.ts";
import { ConsoleView } from "./console.ts";
import { setupDesktop } from "./desktop.ts";
import { openStore } from "./store.ts";
import { ClockPanel } from "./panel.ts";
import { startTicker } from "./ticker.ts";

// Verbindet Manager, Controller-Leiste und Panels (ersetzt Main/ClocksControllerStageController der Vorlage).
export interface AppOptions {
  intro: string[]; // erste Zeilen der Konsole (Willkommenstext, Version)
}

export function startApp(options: AppOptions): void {
  const btnAdd = document.getElementById("btn-add") as HTMLButtonElement;
  const btnShow = document.getElementById("btn-show") as HTMLButtonElement;
  const btnClose = document.getElementById("btn-close") as HTMLButtonElement;
  const btnConsole = document.getElementById("btn-console") as HTMLButtonElement;
  const chkRestore = document.getElementById("chk-restore") as HTMLInputElement;
  const chkModern = document.getElementById("chk-modern") as HTMLInputElement;
  // Aussehen: body.modern; Speichern/Menü hängen sich später an modernChanged
  let modernChanged = (): void => {};
  const applyModern = (on: boolean): void => {
    chkModern.checked = on;
    document.body.classList.toggle("modern", on);
  };
  const look = {
    modern: () => chkModern.checked,
    setModern: (on: boolean): void => {
      applyModern(on);
      modernChanged();
    },
  };
  const stage = document.getElementById("stage") as HTMLElement;

  const manager = new ClocksManager();
  const zones = allTimeZones();
  const panels = new Map<number, ClockPanel>();
  let z = 1;

  const sync = (): void => {
    for (const [id, panel] of panels) {
      if (!manager.get(id)) {
        panel.element.remove();
        panels.delete(id);
      }
    }
    for (const clock of manager.items) {
      let panel = panels.get(clock.id);
      if (!panel) {
        panel = new ClockPanel(clock, stage, zones, {
          onClose: () => manager.setVisible(clock.id, false),
          onRemove: () => manager.remove(clock.id),
          onZone: (zone) => manager.setTimeZone(clock.id, zone),
          onColor: (color) => manager.setColor(clock.id, color),
          onSecondColor: (color) => manager.setColor(clock.id, color, "secondColor"),
          onFace: (face) => manager.setFace(clock.id, face),
          onBackground: (color) => manager.setColor(clock.id, color, "background"),
          onBounds: (b) => manager.setBounds(clock.id, b),
          onFocus: () => ++z,
        });
        panels.set(clock.id, panel);
        stage.appendChild(panel.element);
        panel.attach();
      }
      panel.sync();
    }
    // wie in der Vorlage: Show/Close nur aktiv, wenn es Uhren gibt
    btnShow.disabled = !manager.hasItems();
    btnClose.disabled = !manager.hasItems();
  };

  const consoleView = new ConsoleView(
    document.getElementById("console") as HTMLElement,
    document.getElementById("log") as HTMLTextAreaElement,
    { manager, zones, now: () => Date.now(), look },
    options.intro,
  );
  btnConsole.addEventListener("click", () => consoleView.toggle());
  let menu: { refreshMenu(): void } | null = null;

  btnAdd.disabled = false;
  btnAdd.addEventListener("click", () => manager.add());
  btnShow.addEventListener("click", () => manager.showAll());
  btnClose.addEventListener("click", () => manager.closeAll());
  manager.onChange(sync);
  sync();

  new ResizeObserver(() => {
    for (const panel of panels.values()) panel.clamp();
  }).observe(stage);

  startTicker((now) => {
    for (const panel of panels.values()) {
      if (panel.clock.visible) panel.view.update(now);
    }
  });

  // Wiederherstellen: erst laden, danach (und nur danach) automatisch speichern.
  void (async () => {
    const store = await openStore();
    const saved = await store.load();
    let lastKey = stateKey(saved ?? emptyState());
    if (saved) {
      applyModern(saved.modern);
      chkRestore.checked = saved.restore;
      if (saved.restore && !manager.hasItems()) manager.load(saved.clocks);
    }
    let timer = 0;
    const flush = (): void => {
      window.clearTimeout(timer);
      const state = snapshotState(manager, chkRestore.checked, chkModern.checked);
      const key = stateKey(state);
      if (key === lastKey) return;
      lastKey = key;
      void store.save(state);
    };
    const schedule = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, 400);
    };
    manager.onChange(schedule);
    manager.onLayout(schedule);
    modernChanged = (): void => {
      flush();
      menu?.refreshMenu();
    };
    chkModern.addEventListener("change", () => look.setModern(chkModern.checked));
    chkRestore.addEventListener("change", () => {
      flush();
      menu?.refreshMenu();
    });
    // beim Beenden der App nicht auf den Zeitgeber warten
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
    window.addEventListener("pagehide", flush);
    flush();
    menu = await setupDesktop({
      add: () => manager.add(),
      showAll: () => manager.showAll(),
      closeAll: () => manager.closeAll(),
      toggleConsole: () => consoleView.toggle(),
      consoleVisible: () => consoleView.visible,
      modernOn: () => chkModern.checked,
      setModern: (on) => look.setModern(on),
      restoreOn: () => chkRestore.checked,
      setRestore: (on) => {
        chkRestore.checked = on;
        flush();
      },
    });
  })();
}
