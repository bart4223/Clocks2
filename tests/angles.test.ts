import test from "node:test";
import assert from "node:assert/strict";
import { handAngles } from "../src/core/angles.ts";

test("Goldwerte", () => {
  assert.deepEqual(handAngles({ hour: 0, minute: 0, second: 0, millisecond: 0 }), { hour: 0, minute: 0, second: 0 });
  assert.equal(handAngles({ hour: 3, minute: 0, second: 0, millisecond: 0 }).hour, 90);
  assert.deepEqual(handAngles({ hour: 12, minute: 30, second: 30, millisecond: 0 }), { hour: 15, minute: 183, second: 180 });
  assert.deepEqual(handAngles({ hour: 15, minute: 45, second: 20, millisecond: 500 }), { hour: 112.5, minute: 272, second: 123 });
});

// Java-Referenz (Ganzzahl-Arithmetik) aus ClockStageController.RenderLayer1, zusätzlich +90,
// weil die Vorlage ab 3 Uhr zählt, wir ab 12 Uhr.
function javaAngles(HH: number, m: number, s: number, ms: number) {
  const getHour = HH - 12;
  const hour = Math.trunc((getHour * 360) / 12) - 90 + Math.trunc((m * 30) / 60);
  const minute = Math.trunc((m * 360) / 60) - 90 + Math.trunc(s / 10);
  const second = Math.trunc(((s * 1000 + ms) * 360) / 60000) - 90;
  return { hour: hour + 90, minute: minute + 90, second: second + 90 };
}
const mod360 = (a: number) => ((a % 360) + 360) % 360;

test("abgerundet gleich der Java-Vorlage, alle Stunden/Minuten/Sekunden", () => {
  for (let HH = 0; HH < 24; HH++) {
    for (let m = 0; m < 60; m += 1) {
      for (let s = 0; s < 60; s += 7) {
        for (const ms of [0, 1, 499, 999]) {
          const mine = handAngles({ hour: HH, minute: m, second: s, millisecond: ms });
          const java = javaAngles(HH, m, s, ms);
          assert.equal(mod360(Math.floor(mine.hour)), mod360(java.hour), `hour ${HH}:${m}:${s}.${ms}`);
          assert.equal(mod360(Math.floor(mine.minute)), mod360(java.minute), `minute ${HH}:${m}:${s}.${ms}`);
          assert.equal(mod360(Math.floor(mine.second)), mod360(java.second), `second ${HH}:${m}:${s}.${ms}`);
        }
      }
    }
  }
});

test("Winkel bleiben unter 360", () => {
  const a = handAngles({ hour: 23, minute: 59, second: 59, millisecond: 999 });
  assert.ok(a.hour < 360 && a.minute < 360 && a.second < 360);
});
