import test from "node:test";
import assert from "node:assert/strict";
import { APP_NAME } from "../src/core/version.ts";

test("Gerüst läuft", () => {
  assert.equal(APP_NAME, "Clocks");
});
