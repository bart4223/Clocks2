import { colorLabel, colorNames, parseColor } from "./colors.ts";
import { FACE_KINDS, FACE_LABELS, parseFace } from "./faces.ts";
import type { ClocksManager } from "./manager.ts";
import { zonedParts } from "./time.ts";
import { pickZone, searchZones } from "./zones.ts";

// Befehlstabelle: einzige Quelle für Parser, Hilfe und Autovervollständigung
// (wie die Skriptsprache bei Grids: Objekt.Methode Parameter).

export type ParamKind = "clock" | "zone" | "color" | "face" | "onoff" | "command";

export interface ParamDef {
  name: string;
  kind: ParamKind;
  optional?: boolean;
}

export interface CommandContext {
  manager: ClocksManager;
  zones: readonly string[];
  now: () => number;
  // Aussehen der Oberfläche (fehlt in reinen Kerntests)
  look?: { modern(): boolean; setModern(on: boolean): void };
}

export interface CommandDef {
  name: string;
  params: ParamDef[];
  description: string;
  run(ctx: CommandContext, args: string[]): string[];
}

export class CommandError extends Error {}

const PARAM_HELP: Record<ParamKind, string> = {
  clock: "number of a clock (see Clocks.List)",
  zone: "time zone such as Asia/Tokyo; a unique part of the name works too",
  color: "a color name (Tab lists them), #rgb or #rrggbb",
  face: `one of: ${FACE_KINDS.join(", ")}`,
  onoff: "on or off",
  command: "name of a command",
};

const pad2 = (n: number): string => String(n).padStart(2, "0");

function clockById(ctx: CommandContext, arg: string) {
  const clock = ctx.manager.get(Number(arg));
  if (!clock) throw new CommandError(`No clock ${arg}.`);
  return clock;
}

function zoneOrThrow(ctx: CommandContext, input: string): string {
  const pick = pickZone(input, ctx.zones);
  if ("error" in pick) throw new CommandError(pick.error);
  return pick.zone;
}

function colorOrThrow(input: string): string {
  const color = parseColor(input);
  if (!color) throw new CommandError(`Unknown color "${input}". Use a name (${colorNames().join(", ")}) or #rrggbb.`);
  return color;
}

const plural = (n: number): string => (n === 1 ? "1 clock" : `${n} clocks`);

export function usage(cmd: CommandDef): string {
  const params = cmd.params.map((p) => (p.optional ? `[${p.name}]` : `<${p.name}>`));
  return [cmd.name, ...params].join(" ");
}

export const COMMANDS: CommandDef[] = [
  {
    name: "Clock.Add",
    params: [{ name: "zone", kind: "zone", optional: true }],
    description: "Add a clock, optionally in a time zone (default: local)",
    run(ctx, args) {
      const clock = ctx.manager.add(args[0] ? zoneOrThrow(ctx, args[0]) : undefined);
      return [`Clock ${clock.id} added (${clock.timeZone}).`];
    },
  },
  {
    name: "Clock.Remove",
    params: [{ name: "nr", kind: "clock" }],
    description: "Remove a clock",
    run(ctx, args) {
      const clock = clockById(ctx, args[0]);
      ctx.manager.remove(clock.id);
      return [`Clock ${clock.id} removed.`];
    },
  },
  {
    name: "Clock.SetZone",
    params: [
      { name: "nr", kind: "clock" },
      { name: "zone", kind: "zone" },
    ],
    description: "Set the time zone of a clock",
    run(ctx, args) {
      const clock = clockById(ctx, args[0]);
      const zone = zoneOrThrow(ctx, args[1]);
      ctx.manager.setTimeZone(clock.id, zone);
      return [`Clock ${clock.id}: time zone set to ${zone}.`];
    },
  },
  {
    name: "Clock.SetColor",
    params: [
      { name: "nr", kind: "clock" },
      { name: "color", kind: "color" },
    ],
    description: "Set the color of dial and hour/minute hands",
    run(ctx, args) {
      const clock = clockById(ctx, args[0]);
      const color = colorOrThrow(args[1]);
      ctx.manager.setColor(clock.id, color);
      return [`Clock ${clock.id}: color set to ${colorLabel(color)}.`];
    },
  },
  {
    name: "Clock.SetSecondColor",
    params: [
      { name: "nr", kind: "clock" },
      { name: "color", kind: "color" },
    ],
    description: "Set the color of the second hand",
    run(ctx, args) {
      const clock = clockById(ctx, args[0]);
      const color = colorOrThrow(args[1]);
      ctx.manager.setColor(clock.id, color, "secondColor");
      return [`Clock ${clock.id}: second hand color set to ${colorLabel(color)}.`];
    },
  },
  {
    name: "Clock.SetBackground",
    params: [
      { name: "nr", kind: "clock" },
      { name: "color", kind: "color" },
    ],
    description: "Set the background color of the clock face",
    run(ctx, args) {
      const clock = clockById(ctx, args[0]);
      const color = colorOrThrow(args[1]);
      ctx.manager.setColor(clock.id, color, "background");
      return [`Clock ${clock.id}: background set to ${colorLabel(color)}.`];
    },
  },
  {
    name: "Clock.SetFace",
    params: [
      { name: "nr", kind: "clock" },
      { name: "face", kind: "face" },
    ],
    description: "Set the kind of clock face (analog, numerals, roman, digital, binary)",
    run(ctx, args) {
      const clock = clockById(ctx, args[0]);
      const face = parseFace(args[1]);
      if (!face) throw new CommandError(`Unknown face "${args[1]}". Use one of: ${FACE_KINDS.join(", ")}.`);
      ctx.manager.setFace(clock.id, face);
      return [`Clock ${clock.id}: face set to ${face} (${FACE_LABELS[face]}).`];
    },
  },
  {
    name: "Look.Modern",
    params: [{ name: "state", kind: "onoff", optional: true }],
    description: "Switch the modern look on or off (without a parameter: show the current setting)",
    run(ctx, args) {
      if (!ctx.look) throw new CommandError("The look cannot be changed here.");
      if (args[0] !== undefined) {
        const v = args[0].toLowerCase();
        if (v !== "on" && v !== "off") throw new CommandError(`Use on or off, not "${args[0]}".`);
        ctx.look.setModern(v === "on");
      }
      return [`Modern look is ${ctx.look.modern() ? "on" : "off"}.`];
    },
  },
  {
    name: "Clocks.ShowAll",
    params: [],
    description: "Show all clocks",
    run(ctx) {
      if (!ctx.manager.hasItems()) return ["There are no clocks."];
      ctx.manager.showAll();
      return [`${plural(ctx.manager.items.length)} shown.`];
    },
  },
  {
    name: "Clocks.CloseAll",
    params: [],
    description: "Close all clocks (Clocks.ShowAll brings them back)",
    run(ctx) {
      if (!ctx.manager.hasItems()) return ["There are no clocks."];
      ctx.manager.closeAll();
      return [`${plural(ctx.manager.items.length)} closed.`];
    },
  },
  {
    name: "Clocks.List",
    params: [],
    description: "List all clocks with their current time",
    run(ctx) {
      if (!ctx.manager.hasItems()) return ["There are no clocks."];
      const now = ctx.now();
      return ctx.manager.items.map((c) => {
        const t = zonedParts(now, c.timeZone);
        return `Clock ${c.id}  ${c.timeZone}  ${pad2(t.hour)}:${pad2(t.minute)}:${pad2(t.second)}  ${c.visible ? "shown" : "closed"}`;
      });
    },
  },
  {
    name: "Help",
    params: [{ name: "command", kind: "command", optional: true }],
    description: "List all commands, or describe one",
    run(_ctx, args) {
      if (args[0]) {
        const cmd = findCommand(args[0]);
        if (!cmd) throw new CommandError(unknownText(args[0]));
        const lines = [usage(cmd), `  ${cmd.description}`];
        for (const p of cmd.params) lines.push(`  ${p.name}${p.optional ? " (optional)" : ""}: ${PARAM_HELP[p.kind]}`);
        return lines;
      }
      const width = Math.max(...COMMANDS.map((c) => usage(c).length));
      return ["Commands (upper/lower case does not matter, // starts a comment):"].concat(
        COMMANDS.map((c) => `  ${usage(c).padEnd(width)}  ${c.description}`),
      );
    },
  },
  {
    name: "Clear",
    params: [],
    description: "Clear the console",
    run() {
      return [];
    },
  },
];

export function findCommand(name: string): CommandDef | undefined {
  const n = name.toLowerCase();
  return COMMANDS.find((c) => c.name.toLowerCase() === n);
}

function unknownText(name: string): string {
  const n = name.toLowerCase();
  const near = COMMANDS.filter((c) => c.name.toLowerCase().startsWith(n) || c.name.toLowerCase().includes(n)).map((c) => c.name);
  return `Unknown command "${name}".` + (near.length ? ` Did you mean ${near.join(", ")}?` : " Type Help for a list.");
}

export type ParseResult = { cmd: CommandDef; args: string[] } | { error: string } | null;

// null = leere Zeile oder nur Kommentar
export function parseLine(line: string): ParseResult {
  const cut = line.indexOf("//");
  const text = (cut >= 0 ? line.slice(0, cut) : line).trim();
  if (!text) return null;
  const tokens = text.split(/\s+/);
  const cmd = findCommand(tokens[0]);
  if (!cmd) return { error: unknownText(tokens[0]) };
  const rest = tokens.slice(1);
  const args: string[] = [];
  let used = 0;
  for (let i = 0; i < cmd.params.length; i++) {
    const p = cmd.params[i];
    if (p.kind === "zone") {
      const value = rest.slice(i).join(" ");
      if (value) {
        args.push(value);
        used = rest.length;
      }
    } else if (i < rest.length) {
      args.push(rest[i]);
      used = i + 1;
    }
    if (args.length <= i && !p.optional) return { error: `Missing parameter <${p.name}>. Usage: ${usage(cmd)}` };
    if (p.kind === "clock" && args[i] !== undefined && !/^\d+$/.test(args[i])) {
      return { error: `"${args[i]}" is not a clock number. Usage: ${usage(cmd)}` };
    }
  }
  if (used < rest.length) return { error: `Too many parameters. Usage: ${usage(cmd)}` };
  return { cmd, args };
}

export interface ExecResult {
  ok: boolean;
  lines: string[];
  clear: boolean;
}

export function execute(line: string, ctx: CommandContext): ExecResult {
  const parsed = parseLine(line);
  if (parsed === null) return { ok: true, lines: [], clear: false };
  if ("error" in parsed) return { ok: false, lines: [`Error: ${parsed.error}`], clear: false };
  try {
    const lines = parsed.cmd.run(ctx, parsed.args);
    return { ok: true, lines, clear: parsed.cmd.name === "Clear" };
  } catch (e) {
    if (e instanceof CommandError) return { ok: false, lines: [`Error: ${e.message}`], clear: false };
    throw e;
  }
}

export interface Completion {
  // Ab dieser Stelle der Eingabe wird durch einen der Vorschläge ersetzt.
  from: number;
  items: string[];
}

const MAX_ITEMS = 8;

export function complete(line: string, ctx: Pick<CommandContext, "manager" | "zones">): Completion {
  none: {
    if (line.includes("//")) break none;
    const m = /^(\s*)(\S*)(\s*)([\s\S]*)$/.exec(line)!;
    const lead = m[1].length;
    const word = m[2];
    const gap = m[3];
    if (gap === "") {
      if (!word) break none;
      return { from: lead, items: commandNames(word) };
    }
    const cmd = findCommand(word);
    if (!cmd) break none;
    const base = lead + word.length + gap.length;
    const tokens = [...m[4].matchAll(/\S+/g)].map((t) => ({ text: t[0], start: base + (t.index ?? 0) }));
    const endsWithSpace = /\s$/.test(line);
    let index = endsWithSpace ? tokens.length : tokens.length - 1;
    let start = endsWithSpace ? line.length : tokens[tokens.length - 1].start;
    // Ein Zonenparameter nimmt den Rest der Zeile ("new york"): Vorschläge ab seinem ersten Wort.
    const zoneAt = cmd.params.findIndex((p) => p.kind === "zone");
    if (zoneAt >= 0 && index >= zoneAt) {
      index = zoneAt;
      start = zoneAt < tokens.length ? tokens[zoneAt].start : line.length;
    }
    const param = cmd.params[index];
    if (!param) break none;
    const typed = line.slice(start);
    let items: string[] = [];
    if (param.kind === "clock") {
      items = ctx.manager.items.map((c) => String(c.id)).filter((id) => id.startsWith(typed));
    } else if (param.kind === "color") {
      items = colorNames().filter((n) => n.startsWith(typed.toLowerCase()));
    } else if (param.kind === "face") {
      items = FACE_KINDS.filter((n) => n.startsWith(typed.toLowerCase()));
    } else if (param.kind === "onoff") {
      items = ["on", "off"].filter((n) => n.startsWith(typed.toLowerCase()));
    } else if (param.kind === "command") {
      items = commandNames(typed);
    } else {
      items = searchZones(typed, ctx.zones, MAX_ITEMS);
    }
    if (items.length === 1 && items[0] === typed) items = [];
    return { from: start, items: items.slice(0, MAX_ITEMS) };
  }
  return { from: 0, items: [] };
}

function commandNames(prefix: string): string[] {
  const p = prefix.toLowerCase();
  const names = COMMANDS.map((c) => c.name);
  const starts = names.filter((n) => n.toLowerCase().startsWith(p));
  const contains = names.filter((n) => !n.toLowerCase().startsWith(p) && n.toLowerCase().includes(p));
  const items = [...starts, ...contains];
  return items.length === 1 && items[0] === prefix ? [] : items.slice(0, MAX_ITEMS);
}
