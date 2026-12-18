import type { SavedClock } from "./clock.ts";
import type { ClocksManager } from "./manager.ts";
import { DEFAULT_FACE, isFaceKind } from "./faces.ts";
import { DEFAULT_BACKGROUND, DEFAULT_COLOR, DEFAULT_SECOND_COLOR } from "./colors.ts";
import { isValidTimeZone } from "./time.ts";

// Gemerkter Zustand: Checkboxen "Restore clocks on start" und "Modern look" und die Uhren (Zone, Farben, Lage, Größe, sichtbar).
export interface SavedState {
  version: 1;
  restore: boolean;
  modern: boolean;
  clocks: SavedClock[];
}

export const MAX_SAVED_CLOCKS = 24;

export function emptyState(): SavedState {
  return { version: 1, restore: false, modern: false, clocks: [] };
}

// Ohne Häkchen werden keine Uhren gemerkt, nur die Einstellung selbst.
export function snapshotState(manager: ClocksManager, restore: boolean, modern = false): SavedState {
  if (!restore) return { ...emptyState(), modern };
  return {
    version: 1,
    restore: true,
    modern,
    clocks: manager.items.slice(0, MAX_SAVED_CLOCKS).map((c) => ({
      timeZone: c.timeZone,
      color: c.color,
      secondColor: c.secondColor,
      background: c.background,
      face: c.face,
      visible: c.visible,
      x: c.x,
      y: c.y,
      width: c.width,
      height: c.height,
    })),
  };
}

export function stateKey(state: SavedState): string {
  return JSON.stringify(state);
}

const num = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(Math.max(v, min), max) : fallback;

const hex = (v: unknown, fallback: string): string => (typeof v === "string" && /^#[0-9a-f]{6}$/.test(v) ? v : fallback);

// Prüft Gespeichertes (kann alt, beschädigt oder von Hand verändert sein); null = unbrauchbar.
export function parseState(raw: unknown): SavedState | null {
  let data = raw;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof data !== "object" || data === null) return null;
  const o = data as Record<string, unknown>;
  if (o.version !== 1) return null;
  const clocks: SavedClock[] = [];
  if (Array.isArray(o.clocks)) {
    for (const item of o.clocks.slice(0, MAX_SAVED_CLOCKS)) {
      if (typeof item !== "object" || item === null) continue;
      const c = item as Record<string, unknown>;
      if (typeof c.timeZone !== "string" || !isValidTimeZone(c.timeZone)) continue;
      clocks.push({
        timeZone: c.timeZone,
        color: hex(c.color, DEFAULT_COLOR),
        secondColor: hex(c.secondColor, DEFAULT_SECOND_COLOR),
        background: hex(c.background, DEFAULT_BACKGROUND),
        face: isFaceKind(c.face) ? c.face : DEFAULT_FACE,
        visible: c.visible !== false,
        x: num(c.x, -2000, 10000, 16),
        y: num(c.y, 0, 10000, 16),
        width: num(c.width, 260, 4000, 360),
        height: num(c.height, 340, 4000, 440),
      });
    }
  }
  return { version: 1, restore: o.restore === true, modern: o.modern === true, clocks };
}
