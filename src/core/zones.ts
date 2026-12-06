import { isValidTimeZone, localTimeZone } from "./time.ts";

type ZoneSupplier = () => string[];

const defaultSupplier: ZoneSupplier = () => {
  const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
  return intl.supportedValuesOf ? intl.supportedValuesOf("timeZone") : [];
};

// Liste der Zeitzonen (kanonische IANA-Namen, statt der ~600 Java-IDs inkl. veralteter).
export function allTimeZones(supplier: ZoneSupplier = defaultSupplier, local: string = localTimeZone()): string[] {
  const set = new Set<string>(supplier());
  set.add("UTC");
  set.add(local);
  return [...set].sort((a, b) => a.localeCompare(b));
}

const normalize = (s: string): string => s.trim().toLowerCase().replace(/[\s_]+/g, "_");

// Suche für das Auswahlfeld: Stadt-Anfang vor Zonen-Anfang vor Wortanfang vor Teilstring.
export function searchZones(query: string, zones: readonly string[], limit = 12): string[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { zone: string; score: number }[] = [];
  for (const zone of zones) {
    const n = zone.toLowerCase();
    const city = n.split("/").pop() ?? n;
    let score = -1;
    if (n === q) score = 0;
    else if (city.startsWith(q)) score = 1;
    else if (n.startsWith(q)) score = 2;
    else if (n.split(/[/_]/).some((w) => w.startsWith(q))) score = 3;
    else if (n.includes(q)) score = 4;
    if (score >= 0) scored.push({ zone, score });
  }
  scored.sort((a, b) => a.score - b.score || a.zone.localeCompare(b.zone));
  return scored.slice(0, limit).map((s) => s.zone);
}

// Eingabe in eine gültige Zone auflösen (Groß-/Kleinschreibung egal), sonst null.
export function resolveZone(input: string, zones: readonly string[]): string | null {
  const q = normalize(input);
  if (!q) return null;
  const hit = zones.find((z) => z.toLowerCase() === q);
  if (hit) return hit;
  const raw = input.trim();
  if (isValidTimeZone(raw)) {
    return new Intl.DateTimeFormat("en", { timeZone: raw }).resolvedOptions().timeZone;
  }
  return null;
}

export type ZonePick = { zone: string } | { error: string };

// Für die Konsole: exakte Zone, sonst ein eindeutiger Treffer der Suche, sonst Fehlertext.
export function pickZone(input: string, zones: readonly string[]): ZonePick {
  const exact = resolveZone(input, zones);
  if (exact) return { zone: exact };
  const hits = searchZones(input, zones, 6);
  if (hits.length === 1) return { zone: hits[0] };
  if (hits.length === 0) return { error: `Unknown time zone "${input.trim()}".` };
  return { error: `"${input.trim()}" is ambiguous: ${hits.join(", ")}${hits.length === 6 ? ", …" : ""}` };
}
