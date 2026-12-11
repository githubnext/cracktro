import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { ENGINE } from "../scaffold.mjs";

const T = createRequire(import.meta.url)("../engine/treemap.js");
const box = { x: 0, y: 0, w: 1000, h: 600 };

test("nested forests aggregate leaf weights, preserve data and leave input untouched", () => {
  const input = [{ id: "a", value: 999, children: [{ id: "b", value: 3, data: { file: "b" } }, { id: "c", value: 1 }] }, { id: "d", value: 0 }];
  const before = JSON.stringify(input), m = T.normalize(input);
  assert.equal(m.root.total, 4);
  assert.equal(m.root.leaves, 3);
  assert.equal(m.byId.get("b").parent, "a");
  assert.deepEqual(m.byId.get("b").data, { file: "b" });
  assert.equal(JSON.stringify(input), before);
  assert.equal(T.normalize({ name: "unnamed id" }).nodes[0].label, "unnamed id");
  assert.ok(ENGINE.includes("treemap.js"), "scaffold ships the viewer");
});

test("flat forests accept unordered parents and reject malformed or cyclic hierarchies", () => {
  const m = T.normalize({ nodes: [{ id: "leaf", parent: "branch", value: 7 }, { id: "branch" }, { id: "other", value: 2 }] });
  assert.equal(m.root.total, 9);
  assert.equal(m.byId.get("branch").leaves, 1);
  for (const data of [
    { nodes: [{ id: "a", parent: "b" }, { id: "b", parent: "a" }] },
    { nodes: [{ id: "ok" }, { id: "a", parent: "a" }] },
    { nodes: [{ id: "a", parent: "missing" }] },
    [{ id: "a" }, { id: "a" }],
    { id: "a", children: {} },
    { id: "a", value: -1 }, { id: "a", value: NaN }, { id: "a", value: Infinity },
    [{ value: Number.MAX_VALUE }, { value: Number.MAX_VALUE }],
  ]) assert.throws(() => T.normalize(data), /CracktroTreemap:/);
  const cycle = { id: "cycle", children: [] }; cycle.children.push(cycle);
  assert.throws(() => T.normalize(cycle), /cyclic/);
});

test("binary tiles partition a branch proportionally without overlap and omit zero weights", () => {
  const m = T.normalize([{ id: "a", value: 6 }, { id: "b", value: 3 }, { id: "c", value: 1 }, { id: "zero", value: 0 }]);
  const ts = T.tiles(m.root, box).filter(t => t.depth === 1);
  assert.equal(ts.length, 3);
  const area = 998 * 579;
  for (const t of ts) assert.ok(Math.abs(t.w * t.h / area - t.node.total / 10) < 1e-10);
  for (const a of ts) for (const b of ts) if (a !== b) {
    assert.ok(a.x + a.w <= b.x + 1e-8 || b.x + b.w <= a.x + 1e-8 || a.y + a.h <= b.y + 1e-8 || b.y + b.h <= a.y + 1e-8);
  }
  assert.deepEqual(T.tiles(T.normalize([{ value: 0 }]).root, box), []);
  assert.deepEqual(T.tiles(T.normalize([]).root, box), []);
});

test("100,000 siblings and a 20,000-deep chain remain stack safe with bounded output", () => {
  const m = T.normalize(Array.from({ length: 100000 }, (_, i) => ({ id: String(i) })));
  assert.equal(m.root.total, 100000);
  const overview = T.tiles(m.root, box);
  assert.ok(overview.length <= 4000, "overview has bounded rendering");
  assert.ok(overview.some(t => t.count > 1), "overview groups subpixel children for zooming");
  const zoomed = T.tiles(m.root, { x: -500000, y: -300000, w: 1000000, h: 600000 }, { width: 1000, height: 600 });
  assert.ok(zoomed.length > 1 && zoomed.length <= 4000);
  assert.ok(zoomed.every(t => t.x < 1000 && t.x + t.w > 0 && t.y < 600 && t.y + t.h > 0));
  const deep = { id: "root" }; let node = deep;
  for (let i = 0; i < 20000; i++) { node.children = [{ id: `d${i}` }]; node = node.children[0]; }
  const d = T.normalize(deep);
  assert.equal(d.root.total, 1);
  assert.ok(T.tiles(d.root, box).length <= 33);
});
