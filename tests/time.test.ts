import test from "node:test";
import assert from "node:assert/strict";
import { zonedParts, isValidTimeZone, zoneDisplayName } from "../src/core/time.ts";

test("Berlin Winterzeit UTC+1", () => {
  const t = zonedParts(Date.UTC(2026, 11, 6, 15, 0, 0, 123), "Europe/Berlin");
  assert.deepEqual(t, { year: 2026, month: 12, day: 6, hour: 16, minute: 0, second: 0, millisecond: 123 });
});

test("Berlin Sommerzeit UTC+2", () => {
  assert.equal(zonedParts(Date.UTC(2026, 6, 1, 10, 0, 0), "Europe/Berlin").hour, 12);
});

test("halbe Stunde: Asia/Kolkata", () => {
  const t = zonedParts(Date.UTC(2026, 0, 1, 0, 0, 0), "Asia/Kolkata");
  assert.equal(t.hour, 5);
  assert.equal(t.minute, 30);
});

test("Tageswechsel: New York", () => {
  const t = zonedParts(Date.UTC(2026, 0, 1, 4, 59, 59), "America/New_York");
  assert.deepEqual([t.year, t.month, t.day, t.hour, t.minute, t.second], [2025, 12, 31, 23, 59, 59]);
});

test("Mitternacht ist Stunde 0, nie 24", () => {
  assert.equal(zonedParts(Date.UTC(2026, 0, 1, 0, 0, 0), "UTC").hour, 0);
});

test("Sommerzeitwechsel Berlin 29.03.2026: 01:59:59 -> 03:00:00", () => {
  const before = zonedParts(Date.UTC(2026, 2, 29, 0, 59, 59), "Europe/Berlin");
  const after = zonedParts(Date.UTC(2026, 2, 29, 1, 0, 0), "Europe/Berlin");
  assert.deepEqual([before.hour, before.minute, before.second], [1, 59, 59]);
  assert.deepEqual([after.hour, after.minute, after.second], [3, 0, 0]);
});

test("Millisekunden vor 1970 bleiben positiv", () => {
  assert.equal(zonedParts(-1, "UTC").millisecond, 999);
});

test("Zeitzonen prüfen und benennen", () => {
  assert.equal(isValidTimeZone("Europe/Berlin"), true);
  assert.equal(isValidTimeZone("Mars/Olympus"), false);
  assert.equal(zoneDisplayName(0, "UTC"), "Coordinated Universal Time");
});
