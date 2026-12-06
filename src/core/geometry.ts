// Proportionen der Vorlage (Radius 200), skaliert mit dem Radius.
export const REFERENCE_RADIUS = 200;

export interface Point {
  x: number;
  y: number;
}

// Punkt relativ zur Mitte; Winkel in Grad im Uhrzeigersinn ab 12 Uhr, y zeigt nach unten (Canvas).
export function pointAt(angleDeg: number, length: number): Point {
  const a = (angleDeg * Math.PI) / 180;
  return { x: Math.sin(a) * length, y: -Math.cos(a) * length };
}

export interface TickLine {
  from: Point;
  to: Point;
  width: number;
  isHour: boolean;
}

export interface Proportions {
  radius: number;
  scale: number;
  hourStroke: number;
  minuteStroke: number;
  hourPointer: number;
  minutePointer: number;
  secondPointer: number;
  hourWidth: number;
  minuteWidth: number;
  secondWidth: number;
  secondBall: number;
  centerDot: number;
  outerWidth: number;
}

export function proportions(radius: number): Proportions {
  const s = radius / REFERENCE_RADIUS;
  return {
    radius,
    scale: s,
    hourStroke: radius / 7,
    minuteStroke: radius / 20,
    hourPointer: radius / 2,
    minutePointer: (radius * 150) / 200,
    secondPointer: (radius * 130) / 200,
    hourWidth: 6 * s,
    minuteWidth: 6 * s,
    secondWidth: 2 * s,
    secondBall: 5 * s,
    centerDot: 10 * s,
    outerWidth: 4 * s,
  };
}

export function tickLines(radius: number): TickLine[] {
  const p = proportions(radius);
  const lines: TickLine[] = [];
  for (let i = 0; i < 60; i++) {
    const isHour = i % 5 === 0;
    const angle = i * 6;
    lines.push({
      from: pointAt(angle, radius - (isHour ? p.hourStroke : p.minuteStroke)),
      to: pointAt(angle, radius),
      width: (isHour ? 4 : 2) * p.scale,
      isHour,
    });
  }
  return lines;
}
