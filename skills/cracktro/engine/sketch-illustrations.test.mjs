import assert from "node:assert/strict";
import { test } from "node:test";
import { behaviors, illustration } from "./sketch-illustrations.js";
import { geometry } from "./sketch-geometry.js";
import { value } from "./sketch-value.js";

function sample(parts, values = {}) {
  const frame = { values };
  return Object.fromEntries(parts.map(part => [part.id, Object.fromEntries(
    Object.entries(part).map(([key, binding]) => [key, value(binding, frame)]),
  )]));
}

test("moving tank keeps its base fixed relative to its housing and exposes the actual surface", () => {
  const parts = illustration("tank", { id: "store", x: "--x", y: 20, width: 200, height: 50, level: "--level" });
  const at = n => sample(parts, { "--x": 10 + n, "--level": n })["store.liquid"];
  assert.equal(at(0).opacity, 0);
  assert.equal(at(.5).height, 21.5);
  assert.equal(at(1).height, 43);
  assert.deepEqual(at(.5).anchors.surface, [110.5, at(.5).y]);
  assert.equal(at(.5).y + at(.5).height, at(1).y + at(1).height);
  assert.equal(at(2).height, at(1).height);
});

test("queue fills from its front without changing identities or losing a parent fade", () => {
  const parts = illustration("queue", { id: "q", count: "--count", capacity: 4, width: 400, height: 90, opacity: .5 });
  const half = sample(parts, { "--count": 2 });
  const full = sample(parts, { "--count": 4 });
  assert.equal(Object.keys(full).length, parts.length);
  assert.deepEqual(half["q.item0.box"], full["q.item0.box"]);
  assert.equal(half["q.item0.box"].opacity, .5);
  assert.equal(half["q.item2.box"].opacity, 0);
  assert.equal(full["q.item2.box"].opacity, .5);
  assert.equal(half["q.rail"].anchors.back[0], 200);
  assert.deepEqual(sample(parts, { "--count": 2 }), half);
});

test("large queues degrade to a proportional aggregate, not an unbounded list or a clipped count", () => {
  const parts = illustration("queue", { id: "q", count: "--count", capacity: 1e6, width: 400 });
  assert.ok(parts.length < 10);
  const aggregate = count => sample(parts, { "--count": count })["q.density"];
  assert.equal(aggregate(0).opacity, 0);
  assert.equal(aggregate(250000).width, 100);
  assert.equal(aggregate(900000).width, 360);
  assert.throws(() => illustration("queue", { id: "q", capacity: Infinity }), /capacity/);
});

test("poses are functions of the current sample alone, including backwards seeks", () => {
  const parts = illustration("person", { id: "p", stride: f => f.values.step * .25 });
  const pose = step => sample(parts, { step })["p.leftLeg"];
  const before = pose(1);
  assert.notDeepEqual(pose(3).points, before.points);
  assert.deepEqual(pose(1), before);
  assert.deepEqual(before.anchors.foot, before.points.at(-1));
  assert.deepEqual(behaviors.flow([[1, 0], [2, 0], [2, 3]], .5), [2, 1]);
  assert.equal(behaviors.ambient(.25), 1);
});

test("named parts remain independent through graph construction, activation and revision", () => {
  const parts = illustration("gate", {
    id: "release", open: "--open", progress: "--draw",
    parts: { arm: { color: "blue", opacity: "--revised", transform: () => "translate(0 1)" } },
  });
  const at = (draw, open, revised) => sample(parts, { "--draw": draw, "--open": open, "--revised": revised });
  const first = at(.5, 0, 1), opened = at(1, 1, .5);
  assert.equal(first["release.post"].progress, .5);
  assert.deepEqual(first["release.post"].x, opened["release.post"].x);
  assert.equal(opened["release.post"].transform, undefined);
  assert.equal(opened["release.arm"].transform, "translate(0 1)");
  assert.equal(opened["release.arm"].opacity, .5);
  assert.deepEqual(opened["release.arm"].points.at(-1), opened["release.arm"].anchors.tip);
  assert.notDeepEqual(first["release.arm"].anchors.tip, opened["release.arm"].anchors.tip);
  assert.deepEqual(at(.5, 0, 1), first);
  assert.throws(() => illustration("gate", { id: "g", parts: { arm: { id: "post" } } }), /identity/);
});

test("flow is measured in scene units; growth and propagation honor model-provided progress", () => {
  const pipeline = illustration("pipeline", {
    id: "p", points: [[0, 0], [50, 0], [50, 100]], phase: "--flow", width: 400, height: 100,
  });
  const packet = sample(pipeline, { "--flow": .5 })["p.packet"];
  assert.deepEqual([packet.cx, packet.cy], [150, 0]);
  const network = illustration("network", { id: "n", activation: f => f.values.observed });
  const step = sample(network, { observed: .5 });
  assert.deepEqual([step["n.signal0"].progress, step["n.signal2"].progress, step["n.signal4"].progress], [1, .5, 0]);
  const observed = [0, .2, 0, 0, 1];
  const direct = sample(network, { observed });
  assert.deepEqual(observed.map((_, i) => direct[`n.signal${i}`].progress), observed);
  const tree = sample(illustration("tree", { id: "t", growth: "--growth" }), { "--growth": .4 });
  assert.equal(tree["t.roots.center"].progress, 1);
  assert.ok(tree["t.trunk.center"].progress > 0);
  assert.equal(tree["t.center.center"].progress, 0);
});

test("population detail falls with capacity but density still tracks the actual count", () => {
  const at = capacity => illustration("population", { id: "p", capacity, count: "--n", width: 100 });
  assert.ok(at(8).some(p => p.id === "p.member0.head"));
  assert.equal(at(32).length, 32);
  const many = at(1e8);
  assert.ok(many.length < at(32).length);
  const half = sample(many, { "--n": 5e7 });
  assert.equal(half["p.density"].height, half["p.extent"].height / 2);
  assert.equal(sample(many, { "--n": 0 })["p.density"].opacity, 0);
});

test("deformation is independent from observed fracture and stress", () => {
  const bridge = illustration("bridge", { id: "b", stress: "--stress", sag: "--sag", fracture: "--damage" });
  const at = (stress, sag, damage) => sample(bridge, { "--stress": stress, "--sag": sag, "--damage": damage });
  const before = at(0, 0, 0), loaded = at(1, 10, 0), failed = at(0, 0, .3);
  assert.ok(loaded["b.deck"].weight > before["b.deck"].weight);
  assert.deepEqual(loaded["b.deck"].points[0], before["b.deck"].points[0]);
  assert.equal(loaded["b.deck"].points[4][1], before["b.deck"].points[4][1] + 10);
  assert.equal(loaded["b.damage.split"].progress, 0);
  assert.equal(failed["b.damage.split"].progress, .3);
  assert.equal(failed["b.damage.fork"].progress, 0);
});

test("clustering uses supplied assignments; decay, recovery and texture are seekable bindings", () => {
  const points = [[0, 0], [4, 2]], centers = [[0, 2], [8, 6]];
  const group = behaviors.clustering(points, centers, () => [1, 0], "--t");
  const sampleAt = (binding, t) => value(binding, { values: { "--t": t } });
  assert.deepEqual(sampleAt(group, .5), [[4, 3], [2, 2]]);
  assert.deepEqual(sampleAt(group, 0), points);
  assert.deepEqual(behaviors.repulsion(points[0], centers[1], .5), [-4, -3]);
  assert.equal(sampleAt(behaviors.decay("--t", .8), .5), .4);
  assert.equal(sampleAt(behaviors.recovery("--t", .4), .5), .7);
  assert.equal(sampleAt(behaviors.kineticTexture("--t", 30, 10), .25), 40);
});

test("all composed metaphors emit unique stable marks accepted by the sketch geometry engine", () => {
  const kinds = [
    "person", "group", "population", "server", "repository", "document", "message", "parcel",
    "queue", "pipeline", "gate", "conveyor", "gear", "spring", "bridge", "support", "tree", "roots",
    "branch", "network", "funnel", "scale", "clock", "container", "crack", "leak", "barrier",
    "failure", "spotlight", "magnifier", "thoughtBubble",
  ];
  for (const kind of kinds) {
    const parts = illustration(kind, { id: kind, x: "--x", height: 50, width: 80 });
    const marks = sample(parts, { "--x": 10 });
    assert.ok(parts.length > 0 && Object.keys(marks).length === parts.length, kind);
    for (const mark of Object.values(marks)) {
      assert.ok(mark.id.startsWith(`${kind}.`));
      assert.ok(geometry(mark).strokes.length > 0, mark.id);
    }
  }
});
