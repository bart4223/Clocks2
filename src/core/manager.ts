import { createClock } from "./clock.ts";
import type { Clock } from "./clock.ts";
import { isValidTimeZone, localTimeZone } from "./time.ts";

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Listener = () => void;

const CASCADE_STEP = 30;
const CASCADE_COUNT = 8;
const CASCADE_START = 16;

// Entspricht ClocksManager der Vorlage, ohne Threads und ohne Fenster-Verwaltung.
export class ClocksManager {
  private readonly list: Clock[] = [];
  private readonly listeners = new Set<Listener>();
  private adds = 0;
  private nextId = 1;

  get items(): readonly Clock[] {
    return this.list;
  }

  hasItems(): boolean {
    return this.list.length > 0;
  }

  get(id: number): Clock | undefined {
    return this.list.find((c) => c.id === id);
  }

  add(timeZone?: string): Clock {
    const zone = timeZone && isValidTimeZone(timeZone) ? timeZone : localTimeZone();
    const clock = createClock(this.nextId++, zone);
    const step = CASCADE_STEP * (this.adds++ % CASCADE_COUNT);
    clock.x = CASCADE_START + step;
    clock.y = CASCADE_START + step;
    this.list.push(clock);
    this.emit();
    return clock;
  }

  remove(id: number): boolean {
    const i = this.list.findIndex((c) => c.id === id);
    if (i < 0) return false;
    this.list.splice(i, 1);
    this.emit();
    return true;
  }

  setTimeZone(id: number, timeZone: string): boolean {
    const clock = this.get(id);
    if (!clock || !isValidTimeZone(timeZone)) return false;
    if (clock.timeZone !== timeZone) {
      clock.timeZone = timeZone;
      this.emit();
    }
    return true;
  }

  setVisible(id: number, visible: boolean): void {
    const clock = this.get(id);
    if (clock && clock.visible !== visible) {
      clock.visible = visible;
      this.emit();
    }
  }

  showAll(): void {
    this.setAll(true);
  }

  closeAll(): void {
    this.setAll(false);
  }

  // Lage und Größe werden still gemerkt (kein Neuzeichnen der Oberfläche).
  setBounds(id: number, bounds: Bounds): void {
    const clock = this.get(id);
    if (clock) Object.assign(clock, bounds);
  }

  onChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private setAll(visible: boolean): void {
    let changed = false;
    for (const c of this.list) {
      if (c.visible !== visible) {
        c.visible = visible;
        changed = true;
      }
    }
    if (changed) this.emit();
  }

  private emit(): void {
    for (const l of [...this.listeners]) l();
  }
}
