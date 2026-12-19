import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim } from "../sim.mjs";

const { dataset, column, serialize, validate } = CracktroSim.statistics;
const invalid = { codeName: "INVALID_ARGUMENT" };

test("sample and population handles produce detached immutable datasets without reselecting source rows", () => {
  const data = {
    columns: [
      { name: "case", labels: ["a", "a"] },
      { name: "treated", booleans: [false, true] },
      { name: "hours", values: [0, 8], missing: [0] },
    ],
    individual: "case", arm: "treated", pair: "case",
  };
  const design = { method: "stratified", count: 2, replacement: true, strata: "case" };
  const selected = dataset({ indices: [7, 7], data, design });
  const frame = dataset({ size: 2, data });
  assert.deepEqual(selected, { ...data, design });
  assert.deepEqual(frame, data);
  data.columns[1].booleans[0] = true;
  design.count = 4;
  assert.deepEqual(column(selected, "treated"), [0, 1]);
  assert.deepEqual(column(frame, "treated"), [0, 1]);
  assert.equal(selected.design.count, 2);
  assert.throws(() => selected.design.count++, TypeError);
  assert.throws(() => selected.columns[2].missing.pop(), TypeError);
  assert.throws(() => column(selected, "hours"), /missing/);
  assert.throws(() => column(selected, "case"), /numeric/);
});

test("selection remaps missing positions and rejects out-of-frame indices", () => {
  const frame = { columns: [{ name: "outcome", values: [0, 4], missing: [0] }] };
  const { subset } = CracktroSim.statistics;
  assert.deepEqual(subset(frame, [0, 1, 0]).columns[0], { name: "outcome", values: [0, 4, 0], missing: [0, 2] });
  for (const indices of [[-1], [2], [0.1], Array(10001).fill(0)]) assert.throws(() => subset(frame, indices), invalid);
});

test("invalid handles, row misalignment, ambiguous storage and implicit missing values are rejected", () => {
  const data = { columns: [{ name: "x", values: [1, 2] }] };
  for (const source of [
    null, { size: 2 }, { data }, { size: 1, data }, { indices: [0], data },
    { indices: [-1, 1], data }, { indices: [0, 1.5], data }, { ...data, pair: "unknown" },
    { ...data, design: { method: "random", count: 0, replacement: true } },
  ]) assert.throws(() => dataset(source), invalid);
  for (const extra of [
    { values: [1] }, { values: [null, 1] }, { labels: ["a", 1] }, { booleans: [true, 0] },
    { values: [1, 2], booleans: [true, false] }, { values: [1, Infinity] }, { values: [, 1] },
    { values: [1, 2], missing: [0, 0] }, { values: [1, 2], missing: [2] },
  ]) assert.throws(() => validate({ columns: [...data.columns, { name: "y", ...extra }] }), invalid);
});

test("stable bounded JSON sorts nested keys, preserves array order and never calls getters or toJSON", () => {
  const value = { v: ["α", false, null], a: { b: 1, a: "quoted\"" } };
  assert.equal(serialize(value), '{"a":{"a":"quoted\\"","b":1},"v":["α",false,null]}');
  const cycle = {};
  cycle.next = cycle;
  for (const x of [cycle, Infinity, NaN, 1n, [, 1], new Map(), { x: undefined },
    { get x() { assert.fail(); } }, { toJSON() { assert.fail(); } },
    "x".repeat(4 * 1024 * 1024), Array(200001).fill(false)])
    assert.throws(() => serialize(x), invalid);
});
