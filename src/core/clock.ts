import { localTimeZone } from "./time.ts";

export interface Clock {
  id: number;
  timeZone: string;
  color: string;
  secondColor: string;
  visible: boolean;
  // Lage und Größe des Panels (Pixel in der Bühne)
  x: number;
  y: number;
  width: number;
  height: number;
}

let nextId = 1;

// Standardfarben der Vorlage: schwarz, Sekundenzeiger rot.
export function createClock(timeZone: string = localTimeZone()): Clock {
  return {
    id: nextId++,
    timeZone,
    color: "#000000",
    secondColor: "#ff0000",
    visible: true,
    x: 16,
    y: 16,
    width: 360,
    height: 440,
  };
}
