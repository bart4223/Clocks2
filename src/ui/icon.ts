import { handAngles } from "../core/angles.ts";
import { pointAt } from "../core/geometry.ts";

// Dock-Icon: dieselbe Uhr wie im Fenster (hellblau, schwarz, roter Sekundenzeiger), 10:09 wie auf Uhrenwerbung.
export function drawIcon(size = 256): string {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d")!;
  const s = size / 256;
  g.scale(s, s);

  // abgerundetes Quadrat
  const r = 52;
  g.beginPath();
  g.roundRect(8, 8, 240, 240, r);
  g.fillStyle = "#87CEFA";
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = "#5f9fd0";
  g.stroke();

  const mid = 128;
  const R = 92;
  g.strokeStyle = "#000";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(mid, mid, R, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * 30;
    const p1 = pointAt(a, R - 22);
    const p2 = pointAt(a, R);
    g.lineWidth = i % 3 === 0 ? 9 : 6;
    g.beginPath();
    g.moveTo(mid + p1.x, mid + p1.y);
    g.lineTo(mid + p2.x, mid + p2.y);
    g.stroke();
  }

  const angles = handAngles({ hour: 10, minute: 9, second: 36, millisecond: 0 });
  const hand = (angle: number, len: number, width: number, color: string): { x: number; y: number } => {
    const t = pointAt(angle, len);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(mid, mid);
    g.lineTo(mid + t.x, mid + t.y);
    g.stroke();
    return { x: mid + t.x, y: mid + t.y };
  };
  hand(angles.hour, R * 0.5, 13, "#000");
  hand(angles.minute, R * 0.75, 11, "#000");
  const tip = hand(angles.second, R * 0.68, 4, "#e00000");
  g.fillStyle = "#e00000";
  g.beginPath();
  g.arc(tip.x, tip.y, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#000";
  g.beginPath();
  g.arc(mid, mid, 11, 0, Math.PI * 2);
  g.fill();
  return c.toDataURL("image/png");
}
