import type { Clock } from "../core/clock.ts";
import type { Bounds } from "../core/manager.ts";
import { ClockView } from "./clockview.ts";
import { ColorPicker } from "./colorpicker.ts";
import { ZonePicker } from "./zonepicker.ts";

export interface PanelActions {
  onClose(): void;
  onRemove(): void;
  onZone(zone: string): void;
  onColor(color: string): void;
  onSecondColor(color: string): void;
  onBounds(bounds: Bounds): void;
  onFocus(): number; // liefert das nächste z-index
}

const MIN_VISIBLE = 80; // so viel von Titelleiste/Panel bleibt immer in der Bühne greifbar
const TITLE_HEIGHT = 30;

// Ersetzt das eigene Fenster (Stage) einer Uhr in der Vorlage.
export class ClockPanel {
  readonly element: HTMLElement;
  readonly view: ClockView;
  private readonly title: HTMLElement;
  private readonly picker: ZonePicker;
  private readonly colorPicker: ColorPicker;
  private readonly secondPicker: ColorPicker;

  constructor(
    readonly clock: Clock,
    private readonly stage: HTMLElement,
    zones: readonly string[],
    private readonly actions: PanelActions,
  ) {
    this.element = document.createElement("article");
    this.element.className = "panel";

    const bar = document.createElement("header");
    bar.className = "panel-title";
    this.title = document.createElement("span");
    const close = this.button("✕", "Close (Show brings it back)", () => actions.onClose());
    const remove = this.button("🗑", "Remove this clock", () => actions.onRemove());
    bar.append(this.title, close, remove);

    this.picker = new ZonePicker(zones, (z) => actions.onZone(z));
    this.colorPicker = new ColorPicker("Color", "Color of dial and hour/minute hands", (c) => actions.onColor(c));
    this.secondPicker = new ColorPicker("Seconds", "Color of the second hand", (c) => actions.onSecondColor(c));
    const colors = document.createElement("div");
    colors.className = "panel-colors";
    colors.append(this.colorPicker.element, this.secondPicker.element);
    this.view = new ClockView(clock);
    this.element.append(bar, this.picker.element, colors, this.view.element);

    this.element.style.left = `${clock.x}px`;
    this.element.style.top = `${clock.y}px`;
    this.element.style.width = `${clock.width}px`;
    this.element.style.height = `${clock.height}px`;
    this.element.addEventListener("pointerdown", () => this.front(), true);
    this.enableDrag(bar);
    this.sync();
  }

  // Erst nach dem Einfügen in die Bühne aufrufen.
  attach(): void {
    this.front();
    this.view.attach();
    new ResizeObserver(() => this.reportSize()).observe(this.element);
  }

  sync(): void {
    this.title.textContent = `Clock ${this.clock.id}`;
    this.element.style.display = this.clock.visible ? "" : "none";
    this.picker.setValue(this.clock.timeZone);
    this.colorPicker.setValue(this.clock.color);
    this.secondPicker.setValue(this.clock.secondColor);
  }

  // Nach Größenänderung der Bühne wieder in den sichtbaren Bereich holen.
  clamp(): void {
    this.moveTo(this.clock.x, this.clock.y);
    this.report();
  }

  private button(label: string, title: string, handler: () => void): HTMLButtonElement {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.addEventListener("click", handler);
    return b;
  }

  private front(): void {
    this.element.style.zIndex = String(this.actions.onFocus());
  }

  private moveTo(x: number, y: number): void {
    const sw = this.stage.clientWidth;
    const sh = this.stage.clientHeight;
    const pw = this.element.offsetWidth || this.clock.width;
    const cx = Math.min(Math.max(x, MIN_VISIBLE - pw), Math.max(sw - MIN_VISIBLE, 0));
    const cy = Math.min(Math.max(y, 0), Math.max(sh - TITLE_HEIGHT, 0));
    this.element.style.left = `${cx}px`;
    this.element.style.top = `${cy}px`;
    this.clock.x = cx;
    this.clock.y = cy;
  }

  private enableDrag(bar: HTMLElement): void {
    bar.addEventListener("pointerdown", (e) => {
      if ((e.target as HTMLElement).closest("button")) return;
      e.preventDefault();
      bar.setPointerCapture(e.pointerId);
      const sx = e.clientX;
      const sy = e.clientY;
      const ox = this.clock.x;
      const oy = this.clock.y;
      const move = (ev: PointerEvent): void => this.moveTo(ox + ev.clientX - sx, oy + ev.clientY - sy);
      const done = (): void => {
        bar.removeEventListener("pointermove", move);
        bar.removeEventListener("pointerup", done);
        bar.removeEventListener("pointercancel", done);
        this.report();
      };
      bar.addEventListener("pointermove", move);
      bar.addEventListener("pointerup", done);
      bar.addEventListener("pointercancel", done);
    });
  }

  private reportSize(): void {
    if (this.element.offsetWidth === 0 || this.element.offsetHeight === 0) return; // ausgeblendet
    this.report();
  }

  private report(): void {
    this.actions.onBounds({
      x: this.clock.x,
      y: this.clock.y,
      width: this.element.offsetWidth || this.clock.width,
      height: this.element.offsetHeight || this.clock.height,
    });
  }
}
