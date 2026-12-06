import { ClocksManager } from "../core/manager.ts";
import { allTimeZones } from "../core/zones.ts";
import { ConsoleView } from "./console.ts";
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
    { manager, zones, now: () => Date.now() },
    options.intro,
  );
  btnConsole.addEventListener("click", () => consoleView.toggle());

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
}
