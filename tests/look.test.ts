import assert from "node:assert/strict";
import test from "node:test";
import { complete, execute } from "../src/core/commands.ts";
import { ClocksManager } from "../src/core/manager.ts";
import { emptyState, parseState, snapshotState } from "../src/core/state.ts";

test("Modern look wird gemerkt, auch ohne Wiederherstellen", () => {
  const m = new ClocksManager();
  m.add("UTC");
  assert.equal(snapshotState(m, false, true).modern, true);
  assert.deepEqual(snapshotState(m, false, true).clocks, []);
  assert.equal(snapshotState(m, true, true).modern, true);
  assert.equal(parseState(JSON.stringify(snapshotState(m, true, true)))!.modern, true);
  assert.equal(parseState({ version: 1, restore: false, clocks: [] })!.modern, false); // alte Speicherstände
  assert.equal(parseState({ version: 1, modern: "ja", clocks: [] })!.modern, false);
  assert.equal(emptyState().modern, false);
});

test("Look.Modern", () => {
  const manager = new ClocksManager();
  let modern = false;
  const ctx = { manager, zones: ["UTC"], now: () => 0, look: { modern: () => modern, setModern: (on: boolean) => void (modern = on) } };
  assert.equal(execute("Look.Modern", ctx).lines[0], "Modern look is off.");
  assert.equal(execute("look.modern ON", ctx).lines[0], "Modern look is on.");
  assert.equal(modern, true);
  assert.equal(execute("Look.Modern off", ctx).lines[0], "Modern look is off.");
  assert.match(execute("Look.Modern maybe", ctx).lines[0], /^Error: Use on or off/);
  assert.deepEqual(complete("Look.Modern o", ctx).items, ["on", "off"]);
  assert.match(execute("Look.Modern on", { manager, zones: [], now: () => 0 }).lines[0], /^Error: The look cannot be changed here/);
});
