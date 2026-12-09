import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const scan = readFileSync(new URL("./scan.js", import.meta.url), "utf8");
const runtime = readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8");

test("scan opens each dialog through its runtime accessible name", () => {
  const rows = [...scan.matchAll(/\["([a-z-]+)", "([^"]+)", "([^"]+)"\]/g)];
  assert.deepEqual(rows.map(row => row[1]), ["search", "slide-map", "share"]);
  for (const [, state, buttonName] of rows) {
    assert.ok(
      runtime.includes(`"aria-label": ${JSON.stringify(buttonName)}`),
      `${state}: no runtime button has aria-label "${buttonName}"`,
    );
  }
});
