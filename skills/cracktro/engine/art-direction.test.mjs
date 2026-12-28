import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import art from "./art-direction.js";
import { Scene } from "./cracktro3d.js";
import { CracktroVoxels } from "./voxels.js";
import { engineFiles, syncOptionalScripts } from "../scaffold.mjs";
import studies from "../art-direction/studies.js";
import { catalog } from "../art-direction/catalog.mjs";
import { importRows } from "../art-direction/import.mjs";

const [queue, risk, crowd, incident] = studies;
const read = path => readFileSync(new URL(`../art-direction/${path}`, import.meta.url), "utf8");
const frame = (...values) => Object.freeze({ values: Object.freeze(Object.fromEntries(values.map((v, i) => [`--reveal-${i+1}`, v]))) });

test("optional page compiler does not pull in the spatial renderer or change classic descriptions", () => {
  const source = "CracktroArt.compile(description)";
  assert.ok(!engineFiles("").includes("art-direction.js"));
  assert.ok(!engineFiles(source).includes("cracktro3d.js"));
  assert.ok(engineFiles(source).includes("art-direction.d.ts"));
  assert.ok(engineFiles("", ["art-direction"]).includes("art-direction.js"));
  const html = '<script type="module" src="./runtime.js"></script>\n<script type="module" src="./deck.js"></script>';
  const once = syncOptionalScripts(html, ["art-direction"]);
  assert.equal(syncOptionalScripts(once, ["art-direction"]), once);
  assert.ok(once.indexOf("art-direction.js") > 0 && once.indexOf("art-direction.js") < once.indexOf("deck.js"));
  assert.equal(new Scene({ objects: [{ id: "old" }] }).nodes.get("old").geometry.count, 36);
  assert.equal(catalog(), read("catalog.md"));
});

test("all recipes compile to existing scenes; seek, interleaved Next, rewind and replay are absolute", () => {
  for (const spec of studies) {
    const d = art.compile(spec);
    assert.deepEqual(d.scene, art.compile(structuredClone(spec)).scene);
    assert.equal(d.report.errors.length, 0);
    assert.equal(d.scene.objects.length === 0, spec.medium === "2d");
    const scene = new Scene(d.scene);
    for (const f of [frame(), frame(1, 1, 1), frame(.9, .7, .3), frame()])
      scene.sample(1.5, f, undefined, d.options.update);
    assert.deepEqual([...scene.nodes.keys()], d.scene.objects.map(x => x.id));
  }
  const d = art.compile(risk), scene = new Scene(d.scene);
  const pose = f => {
    scene.sample(1.5, f, null, d.options.update);
    return [[...scene.camera.position], scene.nodes.get("strip-3").scale[1]];
  };
  const start = pose(frame(1)), mid = pose(frame(.75, .5, .25)), end = pose(frame(1, 1));
  assert.deepEqual(start[0], mid[0]);
  assert.deepEqual(mid[0], end[0]);
  assert.ok(start[1] < mid[1] && mid[1] < end[1]);
  assert.deepEqual(pose(frame(1, .5)), mid);
  assert.ok(Object.isFrozen(d.sample(frame())));
  assert.throws(() => d.sample(frame(NaN)), /Non-finite/);
});

test("roles, resolved edges, stills, non-color cues, caps, native lifecycle and hybrid identity fail closed", () => {
  for (const [code, change] of [
    ["role", s => s.cast[0].role = "noise"],
    ["identity", s => s.cast[1].id = s.cast[0].id],
    ["relationship", s => s.relationships[0].to = "missing"],
    ["relationship", s => s.relationships[0].type = "hides"],
    ["focus", s => s.composition.focus = ["strip-1", "strip-2"]],
    ["camera-lock", s => s.hybrid.phases[2].view = "track"],
    ["camera-lock", s => delete s.hybrid.phases[2].cameraLocked],
    ["identity", s => s.hybrid.keys[0].spatial = "absent"],
    ["identity", s => s.hybrid.keys[1].target = "#profile-0"],
    ["identity", s => s.hybrid.keys[0].members = ["a", "a"]],
    ["identity", s => s.cast[0].members = ["a", "b"]],
    ["order", s => s.hybrid.reorder = true],
    ["endpoint", s => s.hybrid.phases.at(-1).exact = false],
    ["determinism", s => delete s.seed],
    ["conclusion", s => s.accessibility.conclusion = " "],
    ["still", s => s.export.stage = "tilt"],
    ["palette", s => s.accessibility.redundantCues = ["color"]],
    ["ambient", s => s.cast[0].ambient = "sway"],
    ["native", s => s.cast[0].native = { geometry: "sphere" }],
    ["lifecycle", s => s.cast[0].native = { pass: { setup() {} } }],
    ["budget", s => s.budget = { triangles: 90 }],
  ]) {
    const spec = structuredClone(risk);
    change(spec);
    assert.ok(art.check(spec).errors.some(x => x.code === code), code);
    assert.throws(() => art.compile(spec), TypeError);
  }
});

test("role defaults, reviewed geometry, reduced LOD and instanced accepted counts", () => {
  assert.ok(art.lod("evidence", 10) > art.lod("context", 10));
  assert.equal(art.lod("atmosphere", 10), 0);
  const s = structuredClone(queue);
  const jobs = s.cast.find(x => x.id === "jobs");
  jobs.count = 16;
  jobs.source = "waiting";
  const bay = s.cast[0];
  bay.native = { geometry: { mode: "lines", positions: [0,0,0, 1,0,0] }, material: "unlit" };
  bay.budget = { drawCalls: 1, instances: 0, triangles: 0, dynamicBytes: 0 };
  const d = art.compile(s), scene = new Scene(d.scene);
  assert.equal(scene.nodes.get("bay").geometry.mode, "lines");
  const family = scene.nodes.get("jobs");
  assert.equal(family.instances.length, 16 * 19);
  scene.sample(1, frame(), { state: { waiting: 9 } }, d.options.update);
  assert.equal(family.count, 9);
  const version = family.version;
  scene.sample(1, frame(1), { state: { waiting: 0 } }, d.options.update);
  assert.equal(family.count, 0);
  assert.equal(family.version, version);
  assert.throws(() => scene.sample(1, frame(), { state: { waiting: 17 } }, d.options.update), /population/);
});

test("a voxel mark has one silhouette and preserves native passes, graph transforms and snapshot routing", t => {
  const spec = structuredClone(queue);
  const volume = { size: [256,96,256], cellSize: .02, palette: { shell: { color: "#72a2ce" } },
    source: { type: "cells", cells: [[3,4,5,"shell"]] }, maxPatches: 1,
    bind: { "position.y": "--reveal-1", visible: "--reveal-2", sliceZ: { channel: "--reveal-1", from: 1, to: .5 } } };
  const mark = { id: "jobs", visual: "voxels", role: "evidence", volume, rect: [.1,.2,.3,.4] };
  const pass = { before() {}, draw() {} };
  spec.cast = [mark, { id: "base", role: "reference", native: { pass },
    budget: { drawCalls: 2, triangles: 128, instances: 0, dynamicBytes: 0 } }];
  spec.relationships = [{ from: "base", type: "supports", to: "jobs" }];
  spec.staging = [{ id: "whole" }, { id: "section", kind: "encoding", target: "jobs", cameraLocked: true },
    { id: "inspect", hold: true }];
  assert.throws(() => art.compile(spec), /CracktroVoxels/);
  globalThis.CracktroVoxels = CracktroVoxels;
  t.after(() => { delete globalThis.CracktroVoxels; });
  const d = art.compile(spec);
  assert.equal(d.report.metrics.length, 1);
  assert.deepEqual(d.report.totals, { drawCalls: 3, triangles: 140, instances: 0, dynamicBytes: 521 });
  assert.equal(d.options.passes[0], d.passes[0]);
  assert.equal(d.options.passes[1], pass);
  assert.equal(d.options.prepare, d.prepare);
  const scene = new Scene(d.scene);
  const node = scene.nodes.get("jobs");
  assert.equal(node.geometry, undefined);
  for (const v of [0, 1, .5, 0]) {
    scene.sample(1, frame(v, v), { state: { voxels: { revision: 1, bricks: [] } } }, d.options.update);
    assert.deepEqual([node.position[1], node.scale[1], node.shown], [v, 1, v > 0]);
  }
  assert.throws(() => scene.sample(1, frame(), { revision: 2, bricks: [{ volume: "unknown" }] }, d.options.update), /Unknown/);
  for (const invalid of [{ count: 50 }, { ambient: "sway" }, { native: {} }, { size: [1,1,1] }, { volume: undefined }])
    assert.throws(() => art.compile({ ...spec, cast: [{ ...mark, ...invalid }, spec.cast[1]] }), /volume/);
  assert.throws(() => art.compile({ ...spec, composition: { ...spec.composition, pattern: "paired-worlds",
    focus: ["jobs", "base"] } }), /focus/);
});

test("dressing placement ignores traversal order, reserves critical regions and is optional", () => {
  const s = structuredClone(crowd);
  const placements = art.compile(s).report.dressing;
  assert.ok(placements.length);
  s.cast.reverse();
  assert.deepEqual(art.compile(s).report.dressing, placements);
  s.seed++;
  assert.notDeepEqual(art.compile(s).report.dressing, placements);
  s.composition.copySafe = [0,0,1,1];
  assert.deepEqual(art.compile(s).report.dressing, []);
  s.cast[0].motif = "unrelated";
  assert.throws(() => art.compile(s), /dressing/);
});

test("bounds warnings stay advisory; intrusion, measurements and continuity have separate findings", () => {
  const rects = { jobs: [0,0,.5,.5], roof: [0,0,.25,.5] };
  const report = art.check(queue, { rects });
  assert.equal(report.metrics.find(x => x.key === "jobs").visible, .5);
  assert.deepEqual(report.errors, []);
  assert.match(art.readable(report), /occlusion \(evidence:jobs\)/);
  const s = structuredClone(queue);
  s.cast.push({ ...s.cast.at(-1), id: "second-roof", rect: rects.roof });
  assert.equal(art.check(s, { rects }).metrics.find(x => x.key === "jobs").visible, .5);
  s.cast.find(x => x.id === "jobs").critical = true;
  assert.deepEqual(art.check(s, { rects, fps: 29, lifecycle: false }).errors.map(x => x.code), ["safe-area", "fps", "lifecycle"]);
  assert.equal(new Set(studies.map(x => art.check(x).fingerprint)).size, 4);
  assert.deepEqual(art.sameness(studies), []);
  assert.equal(art.sameness([incident, incident]).length, 1);
  assert.deepEqual(art.sameness([incident, { ...incident, continuity: "same crossing after repair" }]), []);
});

test("source register links CSL IDs and preserves report ordinals even on exact duplicate identities", () => {
  const csl = JSON.parse(read("bibliography.csl.json"));
  const register = read("sources.md");
  for (const item of csl) assert.ok(register.includes(item.id) && (item.URL || item.DOI));
  const rows = [csl[0], csl[6], { ...csl[0], id: "different-edition", DOI: "10.1145/37401.37407" }]
    .map((item, i) => ({ item, ordinal: 9 + i, provenance: "fixture" }));
  const result = importRows(csl, rows);
  assert.equal(result.items.length, csl.length + 1);
  assert.deepEqual(result.register.map(x => x.ordinal), [9, 10, 11]);
  assert.deepEqual(result.register.map(x => x.item), rows.map(x => x.item));
  assert.throws(() => importRows(csl, [...rows, rows[0]]), /provenance/);
});
