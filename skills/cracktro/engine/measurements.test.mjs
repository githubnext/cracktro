import { test } from "node:test";
import assert from "node:assert/strict";
import measurements from "./measurements.js";

const metrics = [
  { label: "Runs", value: 1234 },
  { label: "Failure rate", value: 0, unit: "%", digits: 1 },
  { label: "Change", value: -2.345, unit: "ms", digits: 2 },
];

test("stage and reading table share the same formatted snapshot and rows", () => {
  const result = measurements.create({ kind: "measured", snapshot: "2026-06-01", window: "30 days", metrics });
  assert.equal(result.label, "Measured · Snapshot: 2026-06-01 · Window: 30 days");
  assert.deepEqual(result.rows, [["Runs", "1,234"], ["Failure rate", "0.0%"], ["Change", "-2.35 ms"]]);
  assert.deepEqual(result.reading.blocks, [
    { type: "table", caption: result.label, columns: ["Metric", "Value"], rows: result.rows },
  ]);
  assert.equal(measurements.format({ value: 0.00001 }), "0.00001");
});

test("illustrations need no runtime; ambiguous or missing values are not measurements", () => {
  const result = measurements.create({ kind: "illustrative", metrics });
  assert.equal(result.reading.blocks[0].caption, "Illustrative");
  assert.equal(result.evidenceButton(), null);
  assert.throws(() => measurements.create({ metrics }), /measured or illustrative/);
  assert.throws(() => measurements.create({ kind: "measured", metrics, window: " " }), /window/);
  for (const value of [null, "0", NaN, Infinity]) assert.throws(() => measurements.format({ value }), /finite/);
  assert.throws(() => measurements.format({ value: 1, digits: -1 }), /digits/);
});

test("the runtime owns evidence buttons and validation errors", t => {
  const button = {};
  const evidence = { title: "Source excerpt" };
  const error = new Error("invalid excerpt");
  t.after(() => { delete globalThis.CracktroDeck; });
  globalThis.CracktroDeck = {
    evidence(config) {
      if (config !== evidence) throw error;
      return button;
    },
  };
  const options = { kind: "measured", metrics, evidence };
  assert.equal(measurements.create(options).evidenceButton(), button);
  assert.throws(() => measurements.create({ ...options, evidence: null }).evidenceButton(), error);
});
