import test from "node:test";
import assert from "node:assert/strict";
import { COMMANDS, complete, execute, parseLine } from "../src/core/commands.ts";
import type { CommandContext } from "../src/core/commands.ts";
import { ClocksManager } from "../src/core/manager.ts";

const ZONES = ["America/New_York", "Asia/Kolkata", "Asia/Tokyo", "Europe/Berlin", "Europe/London", "UTC"];
const NOW = Date.UTC(2026, 11, 6, 9, 10, 30);

function ctx(): CommandContext {
  return { manager: new ClocksManager(), zones: ZONES, now: () => NOW };
}
const run = (c: CommandContext, line: string) => execute(line, c);

test("Tabelle: alle Befehle da", () => {
  assert.deepEqual(
    COMMANDS.map((c) => c.name),
    ["Clock.Add", "Clock.Remove", "Clock.SetZone", "Clocks.ShowAll", "Clocks.CloseAll", "Clocks.List", "Help", "Clear"],
  );
});

test("leere Zeile und Kommentar: keine Ausgabe", () => {
  const c = ctx();
  assert.deepEqual(run(c, "   "), { ok: true, lines: [], clear: false });
  assert.deepEqual(run(c, "// nur Kommentar"), { ok: true, lines: [], clear: false });
});

test("Clock.Add: lokal, mit Zone, mit Teilname, Groß-/Kleinschreibung egal", () => {
  const c = ctx();
  assert.match(run(c, "Clock.Add").lines[0], /^Clock 1 added \(/);
  assert.equal(run(c, "clock.add Asia/Tokyo").lines[0], "Clock 2 added (Asia/Tokyo).");
  assert.equal(run(c, "CLOCK.ADD new york").lines[0], "Clock 3 added (America/New_York).");
  assert.equal(run(c, "Clock.Add berlin // Kommentar").lines[0], "Clock 4 added (Europe/Berlin).");
  assert.equal(c.manager.items.length, 4);
});

test("Clock.Add: unbekannte und mehrdeutige Zone", () => {
  const c = ctx();
  assert.equal(run(c, "Clock.Add Nirgendwo").lines[0], 'Error: Unknown time zone "Nirgendwo".');
  const amb = run(c, "Clock.Add asia");
  assert.equal(amb.ok, false);
  assert.match(amb.lines[0], /ambiguous: Asia\/Kolkata, Asia\/Tokyo/);
  assert.equal(c.manager.items.length, 0);
});

test("Clock.SetZone und Clock.Remove", () => {
  const c = ctx();
  run(c, "Clock.Add UTC");
  assert.equal(run(c, "Clock.SetZone 1 london").lines[0], "Clock 1: time zone set to Europe/London.");
  assert.equal(c.manager.get(1)?.timeZone, "Europe/London");
  assert.equal(run(c, "Clock.Remove 1").lines[0], "Clock 1 removed.");
  assert.equal(c.manager.hasItems(), false);
});

test("Fehler: unbekannte Uhr, fehlende/zu viele Parameter, keine Zahl", () => {
  const c = ctx();
  assert.equal(run(c, "Clock.Remove 99").lines[0], "Error: No clock 99.");
  assert.equal(run(c, "Clock.SetZone 1").lines[0], "Error: Missing parameter <zone>. Usage: Clock.SetZone <nr> <zone>");
  assert.equal(run(c, "Clock.Remove").lines[0], "Error: Missing parameter <nr>. Usage: Clock.Remove <nr>");
  assert.equal(run(c, "Clock.Remove 1 2").lines[0], "Error: Too many parameters. Usage: Clock.Remove <nr>");
  assert.equal(run(c, "Clock.Remove abc").lines[0], 'Error: "abc" is not a clock number. Usage: Clock.Remove <nr>');
  assert.equal(run(c, "Clocks.List extra").ok, false);
});

test("unbekannter Befehl mit Vorschlag", () => {
  const c = ctx();
  assert.match(run(c, "Foo").lines[0], /^Error: Unknown command "Foo"\. Type Help/);
  assert.match(run(c, "Clock.A").lines[0], /Did you mean Clock\.Add\?/);
});

test("ShowAll, CloseAll, List", () => {
  const c = ctx();
  assert.equal(run(c, "Clocks.List").lines[0], "There are no clocks.");
  assert.equal(run(c, "Clocks.CloseAll").lines[0], "There are no clocks.");
  run(c, "Clock.Add Asia/Tokyo");
  run(c, "Clock.Add UTC");
  assert.equal(run(c, "Clocks.CloseAll").lines[0], "2 clocks closed.");
  assert.deepEqual(run(c, "Clocks.List").lines, ["Clock 1  Asia/Tokyo  18:10:30  closed", "Clock 2  UTC  09:10:30  closed"]);
  assert.equal(run(c, "Clocks.ShowAll").lines[0], "2 clocks shown.");
  assert.ok(c.manager.items.every((x) => x.visible));
});

test("Help: Übersicht aus der Tabelle, Detail, unbekannter Befehl", () => {
  const c = ctx();
  const all = run(c, "Help").lines;
  assert.equal(all.length, COMMANDS.length + 1);
  assert.ok(all.some((l) => l.includes("Clock.SetZone <nr> <zone>")));
  const one = run(c, "help clock.add").lines;
  assert.equal(one[0], "Clock.Add [zone]");
  assert.match(one.join("\n"), /zone \(optional\)/);
  assert.equal(run(c, "Help Quux").ok, false);
});

test("Clear meldet clear", () => {
  assert.equal(run(ctx(), "Clear").clear, true);
});

test("parseLine: Zonenparameter nimmt den Rest der Zeile", () => {
  const p = parseLine("Clock.SetZone 2 new york");
  assert.ok(p && "cmd" in p);
  if (p && "cmd" in p) assert.deepEqual(p.args, ["2", "new york"]);
});

test("Vervollständigung: Befehlsnamen", () => {
  const c = ctx();
  assert.deepEqual(complete("", c), { from: 0, items: [] });
  assert.deepEqual(complete("clocks.", c).items, ["Clocks.ShowAll", "Clocks.CloseAll", "Clocks.List"]);
  assert.deepEqual(complete("  setz", c), { from: 2, items: ["Clock.SetZone"] });
  assert.deepEqual(complete("Help", c).items, []);
});

test("Vervollständigung: Uhrnummern und Zonen", () => {
  const c = ctx();
  run(c, "Clock.Add UTC");
  run(c, "Clock.Add UTC");
  assert.deepEqual(complete("Clock.Remove ", c), { from: 13, items: ["1", "2"] });
  assert.deepEqual(complete("Clock.Remove 2", c).items, []);
  assert.deepEqual(complete("Clock.SetZone 2 ber", c), { from: 16, items: ["Europe/Berlin"] });
  assert.deepEqual(complete("Clock.Add new y", c), { from: 10, items: ["America/New_York"] });
  assert.deepEqual(complete("Clock.SetZone ", c).items.length, 2);
  assert.deepEqual(complete("Clock.SetZone 2 ", c).items, []);
  assert.deepEqual(complete("Help clock.ad", c), { from: 5, items: ["Clock.Add"] });
});

test("Vervollständigung: nach Kommentar und bei unbekanntem Befehl nichts", () => {
  const c = ctx();
  assert.deepEqual(complete("Clock.Add // x", c).items, []);
  assert.deepEqual(complete("Foo ber", c).items, []);
  assert.deepEqual(complete("Clocks.List x", c).items, []);
});
