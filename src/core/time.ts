// Zeit einer Zeitzone aus EINEM Zeitstempel (ersetzt die vier getrennten
// Calendar/SimpleDateFormat-Abfragen der Java-Vorlage).

export interface ZonedParts {
  year: number;
  month: number; // 1..12
  day: number;
  hour: number; // 0..23
  minute: number;
  second: number;
  millisecond: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export function zonedParts(timestamp: number, timeZone: string): ZonedParts {
  const parts = formatterFor(timeZone).formatToParts(timestamp);
  const get = (type: string): number => {
    const p = parts.find((x) => x.type === type);
    return p ? Number(p.value) : 0;
  };
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
    millisecond: ((timestamp % 1000) + 1000) % 1000,
  };
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

// Langer Zonenname zum Zeitpunkt (z. B. "Central European Standard Time").
export function zoneDisplayName(timestamp: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "long",
  }).formatToParts(timestamp);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? timeZone;
}

// Kurzer Versatz zu UTC zum Zeitpunkt, z. B. "UTC+1", "UTC+5:30", "UTC".
export function zoneOffsetLabel(timestamp: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" }).formatToParts(timestamp);
  const v = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  return v.replace("GMT", "UTC").replace(/^UTC[+-]0(:00)?$/, "UTC");
}
