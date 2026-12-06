import { localTimeZone } from "./time.ts";

export interface Clock {
  id: number;
  timeZone: string;
  color: string;
  secondColor: string;
}

let nextId = 1;

// Standardfarben der Vorlage: schwarz, Sekundenzeiger rot.
export function createClock(timeZone: string = localTimeZone()): Clock {
  return { id: nextId++, timeZone, color: "#000000", secondColor: "#ff0000" };
}
