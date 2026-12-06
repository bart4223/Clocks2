import { zonedParts, zoneDisplayName } from "./time.ts";

const pad = (n: number, w = 2): string => String(n).padStart(w, "0");

// Wie die Logzeile der Vorlage: The time at "<Zone>" is dd.MM.yyyy HH:mm:ss.SSS
export function logLine(timestamp: number, timeZone: string): string {
  const t = zonedParts(timestamp, timeZone);
  const text = `${pad(t.day)}.${pad(t.month)}.${t.year} ${pad(t.hour)}:${pad(t.minute)}:${pad(t.second)}.${pad(t.millisecond, 3)}`;
  return `The time at "${zoneDisplayName(timestamp, timeZone)}" is ${text}`;
}
