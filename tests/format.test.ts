import test from "node:test";
import assert from "node:assert/strict";
import { logLine } from "../src/core/format.ts";
import { createClock } from "../src/core/clock.ts";

test("Logzeile wie die Vorlage", () => {
  assert.equal(
    logLine(Date.UTC(2026, 11, 6, 15, 4, 5, 7), "UTC"),
    'The time at "Coordinated Universal Time" is 06.12.2026 15:04:05.007',
  );
});

test("Logzeile in anderer Zeitzone", () => {
  assert.match(logLine(Date.UTC(2026, 11, 6, 15, 0, 0), "Asia/Tokyo"), /is 07\.12\.2026 00:00:00\.000$/);
});

test("Clock: Standardfarben und eindeutige Ids", () => {
  const a = createClock(1, "UTC");
  const b = createClock(2, "UTC");
  assert.notEqual(a.id, b.id);
  assert.equal(a.color, "#000000");
  assert.equal(a.secondColor, "#ff0000");
});
