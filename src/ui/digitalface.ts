import type { HandAngles } from "../core/angles.ts";
import type { Clock } from "../core/clock.ts";
import { digitalText } from "../core/faces.ts";
import type { ZonedParts } from "../core/time.ts";
import type { ClockFace } from "./face.ts";

// Ziffernanzeige HH:MM in der Hauptfarbe, :SS in der Sekundenfarbe.
export class DigitalFace implements ClockFace {
  private readonly ctx: CanvasRenderingContext2D;
  private size = 0;
  private dpr = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly clock: Clock,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D nicht verfügbar");
    this.ctx = ctx;
  }

  resize(cssSize: number, dpr: number): void {
    this.size = Math.max(1, Math.floor(cssSize));
    this.dpr = dpr;
    this.canvas.style.width = `${this.size}px`;
    this.canvas.style.height = `${this.size}px`;
    this.canvas.width = Math.round(this.size * dpr);
    this.canvas.height = Math.round(this.size * dpr);
  }

  render(t: ZonedParts, _angles: HandAngles): void {
    if (this.size === 0) return;
    const g = this.ctx;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = this.clock.background;
    g.fillRect(0, 0, this.size, this.size);
    const text = digitalText(t);
    const em = this.size * 0.17;
    g.font = `600 ${em}px ui-monospace, Menlo, Consolas, monospace`;
    g.textBaseline = "middle";
    g.textAlign = "left";
    const hm = text.slice(0, 5);
    const ss = text.slice(5);
    const wHm = g.measureText(hm).width;
    const total = wHm + g.measureText(ss).width;
    const x = (this.size - total) / 2;
    const y = this.size / 2;
    g.fillStyle = this.clock.color;
    g.fillText(hm, x, y);
    g.fillStyle = this.clock.secondColor;
    g.fillText(ss, x + wHm, y);
  }
}
