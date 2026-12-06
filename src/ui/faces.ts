import type { ZonedParts } from "./time.ts";

// Arten von Zifferblättern (Phase 5). Reihenfolge = Reihenfolge der Knöpfe im Panel.
export const FACE_KINDS = ["analog", "numerals", "roman", "digital", "binary"] as const;
export type FaceKind = (typeof FACE_KINDS)[number];
export const DEFAULT_FACE: FaceKind = "analog";

export const FACE_LABELS: Readonly<Record<FaceKind, string>> = {
  analog: "Analog",
  numerals: "1–12",
  roman: "I–XII",
  digital: "Digital",
  binary: "Binary",
};

export function parseFace(input: string): FaceKind | null {
  const t = input.trim().toLowerCase();
  return (FACE_KINDS as readonly string[]).includes(t) ? (t as FaceKind) : null;
}

export function isFaceKind(v: unknown): v is FaceKind {
  return typeof v === "string" && (FACE_KINDS as readonly string[]).includes(v);
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

// 1..12 -> I..XII
export function romanNumeral(n: number): string {
  return ROMAN[n - 1] ?? String(n);
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

export function digitalText(t: Pick<ZonedParts, "hour" | "minute" | "second">): string {
  return `${pad2(t.hour)}:${pad2(t.minute)}:${pad2(t.second)}`;
}

// Anzahl der Bits je Spalte: Stunde (Zehner, Einer), Minute, Sekunde – die binär kodierte Dezimaluhr.
export const BCD_BITS = [2, 4, 3, 4, 3, 4] as const;

// Die sechs Ziffern HH MM SS.
export function bcdDigits(t: Pick<ZonedParts, "hour" | "minute" | "second">): number[] {
  return [t.hour, t.minute, t.second].flatMap((v) => [Math.floor(v / 10), v % 10]);
}
