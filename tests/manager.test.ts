import test from "node:test";
import assert from "node:assert/strict";
import { ClocksManager } from "../src/core/manager.ts";

test("leer: keine Uhren", () => {
  const m = new ClocksManager();
  assert.equal(m.hasItems(), false);
  assert.equal(m.items.length, 0);
});

test("add: Uhr mit Zone, sichtbar, eindeutige Ids, meldet Änderung", () => {
  const m = new ClocksManager();
  let changes = 0;
  m.onChange(() => changes++);
  const a = m.add("Asia/Tokyo");
  const b = m.add();
  assert.equal(a.timeZone, "Asia/Tokyo");
  assert.notEqual(a.id, b.id);
  assert.equal(a.visible, true);
  assert.equal(m.hasItems(), true);
  assert.equal(changes, 2);
});

test("add mit ungültiger Zone nimmt die lokale", () => {
  const m = new ClocksManager();
  const c = m.add("Mars/Olympus");
  assert.notEqual(c.timeZone, "Mars/Olympus");
});

test("neue Panels werden gestaffelt, nach 8 geht es von vorn los", () => {
  const m = new ClocksManager();
  const cs = Array.from({ length: 9 }, () => m.add("UTC"));
  assert.deepEqual([cs[0].x, cs[0].y], [16, 16]);
  assert.deepEqual([cs[1].x, cs[1].y], [46, 46]);
  assert.deepEqual([cs[8].x, cs[8].y], [16, 16]);
});

test("Staffelung zählt Hinzufügungen, nicht die aktuelle Anzahl", () => {
  const m = new ClocksManager();
  const a = m.add("UTC");
  m.remove(a.id);
  const b = m.add("UTC");
  assert.equal(b.x, 46);
});

test("remove", () => {
  const m = new ClocksManager();
  const a = m.add("UTC");
  assert.equal(m.remove(a.id), true);
  assert.equal(m.remove(a.id), false);
  assert.equal(m.hasItems(), false);
});

test("setTimeZone prüft die Zone", () => {
  const m = new ClocksManager();
  const a = m.add("UTC");
  assert.equal(m.setTimeZone(a.id, "Europe/Berlin"), true);
  assert.equal(a.timeZone, "Europe/Berlin");
  assert.equal(m.setTimeZone(a.id, "Nirgendwo/Stadt"), false);
  assert.equal(a.timeZone, "Europe/Berlin");
  assert.equal(m.setTimeZone(999, "UTC"), false);
});

test("closeAll / showAll melden nur echte Änderungen", () => {
  const m = new ClocksManager();
  m.add("UTC");
  m.add("UTC");
  let changes = 0;
  m.onChange(() => changes++);
  m.closeAll();
  assert.ok(m.items.every((c) => !c.visible));
  m.closeAll();
  assert.equal(changes, 1);
  m.showAll();
  assert.ok(m.items.every((c) => c.visible));
  assert.equal(changes, 2);
});

test("setVisible einzeln", () => {
  const m = new ClocksManager();
  const a = m.add("UTC");
  const b = m.add("UTC");
  m.setVisible(a.id, false);
  assert.equal(a.visible, false);
  assert.equal(b.visible, true);
});

test("setBounds ist still", () => {
  const m = new ClocksManager();
  const a = m.add("UTC");
  let changes = 0;
  m.onChange(() => changes++);
  m.setBounds(a.id, { x: 5, y: 6, width: 300, height: 400 });
  assert.deepEqual([a.x, a.y, a.width, a.height], [5, 6, 300, 400]);
  assert.equal(changes, 0);
});

test("onChange abmelden", () => {
  const m = new ClocksManager();
  let changes = 0;
  const off = m.onChange(() => changes++);
  m.add("UTC");
  off();
  m.add("UTC");
  assert.equal(changes, 1);
});
