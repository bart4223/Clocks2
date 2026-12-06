import type { HandAngles } from "../core/angles.ts";
import type { Clock } from "../core/clock.ts";
import { romanNumeral } from "../core/faces.ts";
import { pointAt, proportions, tickLines } from "../core/geometry.ts";
import type { ZonedParts } from "../core/time.ts";

// Schnittstelle für Zifferblätter: Analog (mit/ohne Ziffern), digital, binär.
export interface ClockFace {
  resize(cssSize: number, dpr: number): void;
  render(t: ZonedParts, angles: HandAngles): void;
}

export type Numerals = "none" | "arabic" | "roman";

export class AnalogFace implements ClockFace {
  private readonly ctx: CanvasRenderingContext2D;
  private cache: HTMLCanvasElement | null = null;
  private cachedColor = "";
  private size = 0;
  private dpr = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly clock: Clock,
    private readonly numerals: Numerals = "none",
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
    this.cache = null;
  }

  // Zifferblatt (Außenkreis, Striche, Ziffern) einmal zeichnen, nicht in jedem Bild.
  private buildCache(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext("2d")!;
    g.scale(this.dpr, this.dpr);
    const radius = this.size * 0.4;
    const p = proportions(radius);
    const mid = this.size / 2;
    g.strokeStyle = this.clock.color;
    g.lineWidth = p.outerWidth;
    g.beginPath();
    g.arc(mid, mid, radius, 0, Math.PI * 2);
    g.stroke();
    for (const t of tickLines(radius)) {
      g.beginPath();
      g.moveTo(mid + t.from.x, mid + t.from.y);
      g.lineTo(mid + t.to.x, mid + t.to.y);
      g.lineWidth = t.width;
      g.stroke();
    }
    if (this.numerals !== "none") {
      const roman = this.numerals === "roman";
      g.fillStyle = this.clock.color;
      g.font = `600 ${radius * (roman ? 0.15 : 0.19)}px system-ui, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let h = 1; h <= 12; h++) {
        const at = pointAt(h * 30, radius * 0.7);
        g.fillText(roman ? romanNumeral(h) : String(h), mid + at.x, mid + at.y);
      }
    }
    this.cachedColor = this.clock.color;
    return c;
  }

  private hand(angle: number, length: number, width: number, color: string): { x: number; y: number } {
    const g = this.ctx;
    const mid = this.size / 2;
    const tip = pointAt(angle, length);
    g.beginPath();
    g.moveTo(mid, mid);
    g.lineTo(mid + tip.x, mid + tip.y);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
    return { x: mid + tip.x, y: mid + tip.y };
  }

  render(_t: ZonedParts, angles: HandAngles): void {
    if (this.size === 0) return;
    if (!this.cache || this.cachedColor !== this.clock.color) this.cache = this.buildCache();
    const g = this.ctx;
    const p = proportions(this.size * 0.4);
    const mid = this.size / 2;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = this.clock.background;
    g.fillRect(0, 0, this.size, this.size);
    g.drawImage(this.cache, 0, 0, this.size, this.size);
    this.hand(angles.hour, p.hourPointer, p.hourWidth, this.clock.color);
    this.hand(angles.minute, p.minutePointer, p.minuteWidth, this.clock.color);
    const tip = this.hand(angles.second, p.secondPointer, p.secondWidth, this.clock.secondColor);
    g.fillStyle = this.clock.secondColor;
    g.beginPath();
    g.arc(tip.x, tip.y, p.secondBall, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = this.clock.color;
    g.beginPath();
    g.arc(mid, mid, p.centerDot, 0, Math.PI * 2);
    g.fill();
  }
}
