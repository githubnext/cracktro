import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { ENGINE } from "../scaffold.mjs";
import { readFileSync } from "node:fs";
import { fromTree } from "./gh-aw-go.mjs";

const T = createRequire(import.meta.url)("../engine/treemap.js");
const box = { x: 0, y: 0, w: 1000, h: 600 };

test("nested forests aggregate leaf weights, preserve data and leave input untouched", () => {
  const input = [{ id: "a", icon: "package", value: 999, children: [{ id: "b", value: 3, data: { file: "b" } }, { id: "c", value: 1 }] }, { id: "d", value: 0 }];
  const before = JSON.stringify(input), m = T.normalize(input);
  assert.equal(m.root.total, 4);
  assert.equal(m.root.leaves, 3);
  assert.equal(m.byId.get("b").parent, "a");
  assert.equal(m.byId.get("a").icon, "package");
  assert.deepEqual(m.byId.get("b").data, { file: "b" });
  assert.equal(JSON.stringify(input), before);
  assert.equal(T.normalize({ name: "unnamed id" }).nodes[0].label, "unnamed id");
  assert.ok(ENGINE.includes("treemap.js"), "scaffold ships the viewer");
});

test("theme palettes reach the first branching level through single-root wrappers", () => {
  const m = T.normalize({ id: "repo", children: [{ id: "a" }, { id: "b" }] });
  const ts = T.tiles(m.root, box, { palette: ["#ff0000", "#00ff00"] });
  assert.equal(ts.find(t => t.node.id === "a").color, "#ff0000");
  assert.equal(ts.find(t => t.node.id === "b").color, "#00ff00");
});

test("Go snapshot measures tracked blob bytes, includes tests, and rejects truncated/missing sizes", () => {
  const revision = "a".repeat(40);
  const input = { tree: [
    { type: "blob", path: "pkg/a/a.go", size: 12 },
    { type: "blob", path: "pkg/a/a_test.go", size: 20 },
    { type: "blob", path: "README.md", size: 100 },
    { type: "tree", path: "pkg/b.go" },
  ] };
  const snapshot = fromTree(input, revision, "2026-12-11T00:00:00Z");
  assert.deepEqual([snapshot.source.files, snapshot.source.bytes, snapshot.source.tests, snapshot.source.folders], [2, 32, 1, 3]);
  assert.equal(T.normalize(snapshot.tree).root.total, 32);
  assert.throws(() => fromTree({ ...input, truncated: true }, revision), /truncated/);
  assert.throws(() => fromTree({ tree: [{ type: "blob", path: "a.go" }] }, revision), /Missing byte size/);
  const committed = JSON.parse(readFileSync(new URL("./gh-aw-go.json", import.meta.url), "utf8"));
  const model = T.normalize(committed.tree);
  assert.equal(model.root.total, committed.source.bytes);
  assert.equal(model.root.leaves, committed.source.files);
  assert.ok(model.nodes.every(node => node.icon), "all real folders and files carry bundled Octicons");
  assert.match(committed.source.revision, /^[a-f0-9]{40}$/);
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

test("a drawing budget spreads detail across the forest instead of exhausting it in the first tree", () => {
  const m = T.normalize(Array.from({ length: 8 }, (_, i) => ({
    id: `tree-${i}`, children: Array.from({ length: 50 }, (_, j) => ({
      id: `${i}/${j}`, children: Array.from({ length: 50 }, (_, k) => ({ id: `${i}/${j}/${k}` })),
    })),
  })));
  const ts = T.tiles(m.root, box, { maxTiles: 64 });
  assert.ok(ts.length <= 64);
  for (const tree of m.root.children) assert.ok(ts.some(t => t.node === tree && !t.count), `${tree.id} remains individually explorable`);
});
