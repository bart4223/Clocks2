import test from "node:test";
import assert from "node:assert/strict";
import { allTimeZones, pickZone, resolveZone, searchZones } from "../src/core/zones.ts";
import { zoneOffsetLabel } from "../src/core/time.ts";

const ZONES = ["Africa/Cairo", "America/New_York", "Asia/Kolkata", "Asia/Tokyo", "Europe/Berlin", "Europe/London", "Pacific/Auckland", "UTC"];

test("allTimeZones: UTC und lokale Zone sind dabei, sortiert, ohne Doppelte", () => {
  const z = allTimeZones(() => ["Europe/Berlin", "Asia/Tokyo", "Europe/Berlin"], "Europe/Kyiv");
  assert.deepEqual(z, ["Asia/Tokyo", "Europe/Berlin", "Europe/Kyiv", "UTC"]);
});

test("allTimeZones im echten Node: viele Zonen", () => {
  const z = allTimeZones();
  assert.ok(z.length > 300);
  assert.ok(z.includes("Europe/Berlin"));
});

test("Suche: Stadt, Zonenanfang, Wortanfang, Teilstring", () => {
  assert.deepEqual(searchZones("tokyo", ZONES), ["Asia/Tokyo"]);
  assert.deepEqual(searchZones("ber", ZONES), ["Europe/Berlin"]);
  assert.deepEqual(searchZones("york", ZONES), ["America/New_York"]);
  assert.deepEqual(searchZones("new york", ZONES), ["America/New_York"]);
  assert.deepEqual(searchZones("asia", ZONES), ["Asia/Kolkata", "Asia/Tokyo"]);
  assert.deepEqual(searchZones("cific", ZONES), ["Pacific/Auckland"]);
});

test("Suche: Stadtanfang vor Teilstring, leere Eingabe und Limit", () => {
  assert.deepEqual(searchZones("lon", ZONES), ["Europe/London"]);
  assert.deepEqual(searchZones("", ZONES), []);
  assert.equal(searchZones("a", ZONES, 2).length, 2);
  assert.deepEqual(searchZones("zzz", ZONES), []);
});

test("resolveZone: Schreibweise egal, ungültig = null", () => {
  assert.equal(resolveZone("europe/berlin", ZONES), "Europe/Berlin");
  assert.equal(resolveZone("  utc ", ZONES), "UTC");
  assert.equal(resolveZone("Mars/Olympus", ZONES), null);
  assert.equal(resolveZone("", ZONES), null);
});

test("Versatz-Label", () => {
  const winter = Date.UTC(2026, 11, 6, 12, 0, 0);
  assert.equal(zoneOffsetLabel(winter, "Europe/Berlin"), "UTC+1");
  assert.equal(zoneOffsetLabel(winter, "Asia/Kolkata"), "UTC+5:30");
  assert.equal(zoneOffsetLabel(winter, "UTC"), "UTC");
  assert.equal(zoneOffsetLabel(winter, "America/New_York"), "UTC-5");
});

test("pickZone: exakt, eindeutiger Teilname, mehrdeutig, unbekannt", () => {
  assert.deepEqual(pickZone("europe/berlin", ZONES), { zone: "Europe/Berlin" });
  assert.deepEqual(pickZone("tokyo", ZONES), { zone: "Asia/Tokyo" });
  assert.deepEqual(pickZone("new york", ZONES), { zone: "America/New_York" });
  const amb = pickZone("asia", ZONES);
  assert.ok("error" in amb && amb.error.includes("ambiguous"));
  assert.deepEqual(pickZone("Mars", ZONES), { error: 'Unknown time zone "Mars".' });
});
