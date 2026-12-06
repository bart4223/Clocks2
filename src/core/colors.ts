// Farbwahl für Zifferblatt/Zeiger und Sekundenzeiger: Namen der Konsole und #rgb/#rrggbb.
export const NAMED_COLORS: Readonly<Record<string, string>> = {
  black: "#000000",
  white: "#ffffff",
  gray: "#808080",
  red: "#ff0000",
  orange: "#ff8c00",
  yellow: "#ffd700",
  green: "#008000",
  lime: "#32cd32",
  teal: "#008080",
  cyan: "#00bcd4",
  blue: "#0000ff",
  navy: "#000080",
  purple: "#800080",
  magenta: "#ff00ff",
  pink: "#ff69b4",
  brown: "#8b4513",
  skyblue: "#87cefa",
  lightgray: "#d3d3d3",
};

export const DEFAULT_COLOR = NAMED_COLORS.black;
export const DEFAULT_SECOND_COLOR = NAMED_COLORS.red;
// Hintergrund der Vorlage: Color.LIGHTSKYBLUE
export const DEFAULT_BACKGROUND = NAMED_COLORS.skyblue;

export function colorNames(): string[] {
  return Object.keys(NAMED_COLORS);
}

// Name oder #rgb/#rrggbb -> "#rrggbb" (klein); null = ungültig.
export function parseColor(input: string): string | null {
  const text = input.trim().toLowerCase();
  if (Object.hasOwn(NAMED_COLORS, text)) return NAMED_COLORS[text];
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(text);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${h}`;
}

// Für die Ausgabe: Name, wenn es einen gibt, sonst der Hex-Wert.
export function colorLabel(hex: string): string {
  const found = Object.entries(NAMED_COLORS).find(([, v]) => v === hex.toLowerCase());
  return found ? found[0] : hex.toLowerCase();
}
