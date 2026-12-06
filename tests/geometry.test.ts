import test from "node:test";
import assert from "node:assert/strict";
import { pointAt, proportions, tickLines } from "../src/core/geometry.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("pointAt: 12 Uhr oben, 3 Uhr rechts, 6 Uhr unten", () => {
  const top = pointAt(0, 100);
  near(top.x, 0); near(top.y, -100);
  const right = pointAt(90, 100);
  near(right.x, 100); near(right.y, 0);
  const bottom = pointAt(180, 100);
  near(bottom.x, 0); near(bottom.y, 100);
});

test("Proportionen bei Radius 200 wie in der Vorlage", () => {
  const p = proportions(200);
  assert.equal(p.minuteStroke, 10);
  assert.equal(p.hourPointer, 100);
  assert.equal(p.minutePointer, 150);
  assert.equal(p.secondPointer, 130);
  assert.equal(p.hourWidth, 6);
  assert.equal(p.secondWidth, 2);
  assert.equal(p.centerDot, 10);
  assert.ok(Math.abs(p.hourStroke - 200 / 7) < 1e-9);
});

test("Proportionen skalieren mit dem Radius", () => {
  const p = proportions(100);
  assert.equal(p.minutePointer, 75);
  assert.equal(p.secondWidth, 1);
});

test("60 Striche, 12 davon Stundenstriche, Breiten 4 und 2", () => {
  const lines = tickLines(200);
  assert.equal(lines.length, 60);
  assert.equal(lines.filter((l) => l.isHour).length, 12);
  assert.equal(lines[0].width, 4);
  assert.equal(lines[1].width, 2);
  near(lines[0].to.y, -200);
  near(lines[1].to.y, -200 * Math.cos((6 * Math.PI) / 180));
});
