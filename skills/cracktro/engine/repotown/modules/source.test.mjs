import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSource } from "./source.js";

test("parses quoted flow-sequence triggers and comments", () => {
  const parsed = parseSource(`on: ['push', "workflow_dispatch"] # keep these triggers\n`, "run");
  assert.deepEqual(parsed.spec.on, ["push", "workflow_dispatch"]);
});

test("locks malformed flow sequences with many single quotes", () => {
  const malformed = `on: ['${"''".repeat(128)}x]\n`;
  const parsed = parseSource(malformed, "run");
  assert.deepEqual(parsed.spec.on, []);
  assert.match(parsed.locked.on, /^on:/);
});
