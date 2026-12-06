import type { HandAngles } from "../core/angles.ts";
import type { Clock } from "../core/clock.ts";
import { BCD_BITS, bcdDigits } from "../core/faces.ts";
import type { ZonedParts } from "../core/time.ts";
import type { ClockFace } from "./face.ts";

// Binäruhr (BCD): sechs Spalten HH MM SS, unten das niedrigste Bit; Sekundenspalten in der Sekundenfarbe.
export class BinaryFace implements ClockFace {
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
    const digits = bcdDigits(t);
    const cols = digits.length;
    const gap = 0.25; // Lücke zwischen Stunde / Minute / Sekunde, in Spaltenabständen
    const pitch = (this.size * 0.84) / (cols + 2 * gap);
    const r = pitch * 0.36;
    const left = (this.size - pitch * (cols + 2 * gap)) / 2 + pitch / 2;
    const rows = 4;
    const top = this.size / 2 - (pitch * (rows - 1)) / 2;
    for (let c = 0; c < cols; c++) {
      const color = c >= 4 ? this.clock.secondColor : this.clock.color;
      const x = left + (c + Math.floor(c / 2) * gap) * pitch;
      for (let bit = 0; bit < rows; bit++) {
        const y = top + (rows - 1 - bit) * pitch;
        const exists = bit < BCD_BITS[c];
        if (!exists) continue; // diese Bits gibt es in der Spalte nicht
        const on = ((digits[c] >> bit) & 1) === 1;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        if (on) {
          g.fillStyle = color;
          g.fill();
        } else {
          g.globalAlpha = 0.28;
          g.lineWidth = Math.max(1, r * 0.25);
          g.strokeStyle = color;
          g.stroke();
          g.globalAlpha = 1;
        }
      }
    }
  }
}
