import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { renderCatalog } from "../../ambient/catalog.mjs";
import { ambientUniforms, applyAmbient2D, slideLoopDocuments } from "../loop.js";
import { createRuntime, evaluateAt } from "../worker/runtime.js";
import { enginePort } from "../worker/index.js";
import { ambientInstance, recipes, smoothNoise } from "./Ambient.js";

const { Scene } = createRequire(import.meta.url)("../cracktro3d.js");
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} != ${b}`);

test("published recipes match the operator registry; regenerate with node ambient/catalog.mjs", () => {
  assert.equal(readFileSync(new URL("../../ambient/catalog.md", import.meta.url), "utf8").replaceAll("\r\n", "\n"), renderCatalog());
});

function sampler(targets, options = {}, loop = { cues: {} }) {
  const { graph, tracks } = slideLoopDocuments(loop, "test", { targets, ...options });
  const runtime = createRuntime();
  assert.equal(runtime.load(graph, tracks), null);
  return (time, signals) => {
    const { slots, values } = runtime.sampleAt(0, time, signals);
    const poses = {};
    for (const { ambient, prop, slot } of slots) if (ambient) (poses[ambient] ??= {})[prop.slice(10)] = values[slot];
    return poses;
  };
}

test("seek, reorder, insert, synchronize and suppress a seeded population", () => {
  const target = ["drift", "breathe", "glance"];
  const pulse = { type: "pulse", sync: "heartbeat" };
  const sample = sampler({ a: target, b: target, c: pulse, d: pulse }, { seed: 42 });
  const pose = sample(2.5);
  assert.notEqual(pose.a.scale, pose.b.scale);
  assert.notDeepEqual(ambientInstance(pose.a, "north"), ambientInstance(pose.a, "south"));
  assert.deepEqual(ambientInstance(pose.a, "north"), ambientInstance(sample(null).a, "north"));
  assert.deepEqual(pose.c, pose.d);
  assert.notDeepEqual(pose.a, sampler({ a: target }, { seed: 43 })(2.5).a);
  assert.deepEqual(sampler({ b: target, extra: "orbit", a: target }, { seed: 42 })(2.5).a, pose.a);
  sample(1000000);
  assert.deepEqual(sample(2.5), pose);
  const still = sample(null);
  for (const p of Object.values(still)) {
    assert.equal(p.strength, 0);
    for (const [key, value] of Object.entries(recipes[0].neutral)) assert.equal(p[key], value);
  }
});

test("frequency, bias, phase and weighted pose composition use narrative and external signals", () => {
  const hover = { type: "hover", amplitude: .1, bias: .02, frequency: .25, phase: 0, bind: { intensity: "--load", weight: "--idle" } };
  const scale = { type: "breathe", amplitude: .1, period: 4, phase: Math.PI / 2 };
  const sample = sampler({ a: [hover, hover, scale, scale] }, { variation: 0, intensity: "normal" },
    { bindings: { "--idle": "cos(t) * .5" } });
  const signals = Object.freeze({ "--load": .5 });
  close(sample(0, signals).a.scale, 1.21);
  close(sample(1, signals).a.y, .06);
  close(sample(3, signals).a.y, -.04);
  close(sample(3, { "--load": 0 }).a.y, 0);
  assert.throws(() => sample(3), /--load/);
  const calls = [], ctx = { globalAlpha: .8, translate: (...v) => calls.push(v), rotate() {}, scale() {} };
  const p = sample(1, signals).a;
  applyAmbient2D(ctx, p, 100, 10, 15);
  close(calls[0][1], 21);
  assert.deepEqual(calls[1], [-10, -15]);
  const uniforms = ambientUniforms({ t: 0, ambientTime: 1, ambient: { a: p } }, "a");
  close(uniforms.u_offset[1], .06);
  assert.equal(uniforms.u_ambientTime, 1);
});

test("one transfer per seek at a held cue, independent of population size", () => {
  for (const count of [1, 20, 100]) {
    const targets = Object.fromEntries(Array.from({ length: count }, (_, i) => [`agent${i}`, ["hover", "breathe"]]));
    const { graph, tracks } = slideLoopDocuments({ cues: { enter: { duration: 100 } }, ambient: { targets } });
    const sent = [];
    const port = enginePort((msg, transfer) => sent.push(structuredClone(msg, { transfer })));
    port({ type: "init", transport: "transfer" });
    port({ type: "load", graph, tracks });
    sent.length = 0;
    for (const time of [1, 2, 1]) port({ type: "seek", t: .1, ambientTime: time });
    assert.deepEqual(sent.map(m => m.type), ["frame", "frame", "frame"]);
    const [a,b,c] = sent.map(m => m.values);
    assert.equal(a[0], 1);
    assert.notDeepEqual(a,b);
    assert.deepEqual(a,c);
  }
});

test("noise is coherent and bounded; occasional events seek without replay", () => {
  const sample = sampler({ a: { type: "glance", min: 6, max: 9, duration: 1 } }, { variation: 0, intensity: "normal" });
  const starts = [];
  let active = false;
  for (let i = 0; i < 2000; i++) {
    const t = i / 20, noise = smoothNoise(t, 13);
    assert.ok(Math.abs(noise) <= 1 && Math.abs(noise - smoothNoise(t - .0001, 13)) < .001);
    const { rz } = sample(t).a;
    assert.ok(Math.abs(rz) <= .131);
    if (rz && !active) starts.push(t);
    active = !!rz;
  }
  assert.ok(starts.length > 10);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i-1] >= 5.95 && starts[i] - starts[i-1] <= 9.05);
  assert.ok(sample(starts[2] + .2).a.rz);
});

test("local and world pivot transforms follow simulation and graph bindings without drift", () => {
  const angle = { type: "sway", amplitude: Math.PI / 2, phase: Math.PI / 2 };
  const ambient = sampler({ hub: angle, child: { type: "hover", amplitude: .5, phase: Math.PI/2 } },
    { intensity: "normal", variation: 0 })(0);
  const scene = new Scene({ objects: [{ id: "hub", pivot: [1,0,0], scale: [2,2,2], ambient: angle,
    bind: { "position.x": "--x" }, children: [{ id: "child", space: "world", position: [2,0,0] }] }] });
  const frame = { ambient, values: { "--x": 3 } };
  const sample = () => scene.sample(1, frame, { y: 4 }, ({ nodes }, _, s) => { nodes.get("hub").position[1] = s.y; });
  sample();
  const child = scene.nodes.get("child"), first = child.world.slice();
  close(first[12], 5);
  close(first[13], 6.5);
  for (let i = 0; i < 100; i++) sample();
  assert.deepEqual(child.world, first);
  assert.deepEqual([...child.position], [2,0,0]);
  assert.deepEqual([...scene.nodes.get("hub").rotation], [0,0,0]);
});

test("bad recipes fail graph validation before playback", () => {
  for (const invalid of ["missing", { type: "hover", period: 0 }, { type: "glance", duration: 8 },
    { type: "drift", bind: { weight: "code" } }, { type: "pulse", variation: 2 }]) {
    const { graph, tracks } = slideLoopDocuments({ ambient: { targets: { bad: invalid } } });
    assert.throws(() => evaluateAt(graph, tracks, 1), e => e.detail.some(d => d.message.includes("Ambient bad")));
  }
});
