import { handAngles } from "../core/angles.ts";
import type { Clock } from "../core/clock.ts";
import { logLine } from "../core/format.ts";
import { zonedParts } from "../core/time.ts";
import { AnalogFace } from "./face.ts";

// Die Logzeile der Vorlage wurde nur etwa alle 110 ms aktualisiert.
const LOG_INTERVAL_MS = 100;

export class ClockView {
  readonly element: HTMLElement;
  private readonly face: AnalogFace;
  private readonly holder: HTMLElement;
  private readonly log: HTMLTextAreaElement;
  private lastLog = -Infinity;
  private lastLogZone = "";
  private lastDpr = 0;
  private lastBackground = "";

  constructor(readonly clock: Clock) {
    this.element = document.createElement("section");
    this.element.className = "clock";
    this.holder = document.createElement("div");
    this.holder.className = "clock-face";
    const canvas = document.createElement("canvas");
    this.holder.appendChild(canvas);
    this.log = document.createElement("textarea");
    this.log.className = "clock-log";
    this.log.readOnly = true;
    this.log.rows = 2;
    this.element.append(this.holder, this.log);
    this.face = new AnalogFace(canvas, clock);
  }

  // Erst nach dem Einfügen in die Seite aufrufen: die Größe kommt vom Container.
  attach(): void {
    new ResizeObserver(() => this.fit()).observe(this.holder);
    this.fit();
  }

  private fit(): void {
    const w = this.holder.clientWidth;
    const h = this.holder.clientHeight;
    if (w === 0 || h === 0) return; // Panel ist ausgeblendet; beim Einblenden meldet der Observer sich wieder
    this.lastDpr = window.devicePixelRatio || 1;
    this.face.resize(Math.min(w, h), this.lastDpr);
  }

  update(now: number): void {
    if ((window.devicePixelRatio || 1) !== this.lastDpr) this.fit();
    if (this.lastBackground !== this.clock.background) {
      // auch die Ränder neben dem quadratischen Zifferblatt
      this.holder.style.background = this.clock.background;
      this.lastBackground = this.clock.background;
    }
    const t = zonedParts(now, this.clock.timeZone);
    this.face.render(handAngles(t));
    // gedrosselt, aber ein Zonenwechsel zeigt sich sofort
    if (now - this.lastLog >= LOG_INTERVAL_MS || now < this.lastLog || this.lastLogZone !== this.clock.timeZone) {
      this.log.value = logLine(now, this.clock.timeZone);
      this.lastLog = now;
      this.lastLogZone = this.clock.timeZone;
    }
  }
}
