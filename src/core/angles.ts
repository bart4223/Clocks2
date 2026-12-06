import type { ZonedParts } from "./time.ts";

// Winkel in Grad, im Uhrzeigersinn, 0° = 12 Uhr.
// Gleiche Formeln wie die Java-Vorlage, aber ohne die Ganzzahl-Abschneidung
// (die Vorlage sprang in ganzen Grad). Abgerundet ergibt sich der Java-Wert.
export interface HandAngles {
  hour: number;
  minute: number;
  second: number;
}

export function handAngles(t: Pick<ZonedParts, "hour" | "minute" | "second" | "millisecond">): HandAngles {
  return {
    hour: (t.hour % 12) * 30 + t.minute / 2,
    minute: t.minute * 6 + t.second / 10,
    second: ((t.second * 1000 + t.millisecond) * 6) / 1000,
  };
}
