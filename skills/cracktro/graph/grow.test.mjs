import assert from "node:assert/strict";
import { test } from "node:test";
import { Graph } from "./layout.mjs";

export function fixture(count = 4) {
  return {
    format: Graph.FORMAT, version: 1, bbox: { x: -10, y: -10, w: count * 100, h: 40 },
    nodes: Array.from({ length: count }, (_, i) => ({ id: `n${i}`, label: `Node ${i}`, x: i * 100, y: 0, w: 20, h: 20, shape: "box" })),
    edges: Array.from({ length: count - 1 }, (_, i) => ({ source: `n${i}`, target: `n${i + 1}`, d: `M${i * 100},0L${(i + 1) * 100},0` })),
  };
}
const spec = (layout, extra = {}) => ({ order: layout.nodes.map(n => n.id), initial: 1, parents: { n1: "n0", n2: "n1", n3: "n2" }, ...extra });
const advance = (s, ms) => { for (let t = 0; t < ms; t += 16) s.tick(Math.min(16, ms - t)); };

test("growth uses accelerating cadence, parent spawning and immutable baked layouts", () => {
  const layout = fixture(), before = JSON.stringify(layout);
  for (const n of layout.nodes) Object.freeze(n);
  Object.freeze(layout.nodes); Object.freeze(layout);
  const s = Graph.growthState(layout, spec(layout));
  assert.equal(s.count, 1);
  assert.equal(s.layout.nodes[0].w, 20, "opening units draw at full size on the first frame");
  assert.equal(s.layout.nodes[1].w, 0);
  advance(s, 896);
  assert.equal(s.count, 1);
  s.tick(4);
  assert.equal(s.count, 2);
  assert.equal(s.units[1].x < 100, true, "newcomer starts near its parent, not at its anchor");
  advance(s, 800);
  assert.equal(s.count, 2);
  advance(s, 16);
  assert.equal(s.count, 3, "the second gap is 810 ms");
  advance(s, 12000);
  assert.equal(s.done, true);
  assert.equal(s.blend, 1);
  assert.deepEqual(s.layout.nodes, layout.nodes);
  assert.equal(JSON.stringify(layout), before);
});

test("growth selects the bake for the level being filled and can settle immediately", () => {
  const layout = fixture(), small = fixture(2);
  small.nodes[1].x = 40;
  const s = Graph.growthState(layout, spec(layout, { initial: 2, levels: [{ count: 2, layout: small }, { count: 4, layout }] }));
  advance(s, 800);
  assert.ok(s.layout.nodes[1].x < 50);
  advance(s, 200);
  assert.equal(s.count, 3);
  advance(s, 600);
  assert.ok(s.layout.nodes[1].x > 50);
  s.settle();
  assert.equal(s.count, 4);
  assert.equal(s.done, true);
  assert.deepEqual(s.layout.nodes, layout.nodes);
  assert.deepEqual(s.layout.bbox, layout.bbox);
});

test("cluster units move their descendants, and malformed growth contracts fail explicitly", () => {
  const layout = fixture(2);
  layout.clusters = [{ id: "c0", x: -20, y: -20, w: 40, h: 40 }, { id: "c1", x: 80, y: -20, w: 40, h: 40 }];
  layout.nodes.forEach((n, i) => { n.parent = `c${i}`; });
  const config = { order: ["c0", "c1"], parents: { c1: "c0" }, initial: 1 };
  const s = Graph.growthState(layout, config);
  assert.equal(s.layout.clusters[1].w, 0);
  advance(s, 920);
  assert.ok(s.layout.clusters[1].x < 80);
  s.settle();
  assert.deepEqual(s.layout.clusters, layout.clusters);
  assert.throws(() => Graph.growthState(layout, { order: ["c0"] }), /every node/);
  assert.throws(() => Graph.growthState(layout, { ...config, order: ["c0", "c0"] }), /unique/);
  assert.throws(() => Graph.growthState(layout, { ...config, parents: { c0: "c1" } }), /must precede/);
  assert.throws(() => Graph.growthState(layout, { ...config, levels: [{ count: 1, layout }] }), /last level/);
  assert.throws(() => Graph.growthState(layout, { ...config, levels: [{ count: 2, layout: { ...layout, nodes: [] } }] }), /missing node/);
  assert.throws(() => Graph.growthState(layout, { ...config, initial: NaN }), /initial must/);
});
