import assert from "node:assert/strict";
import { test } from "node:test";
import { Scene } from "./cracktro3d.js";
import { bloodSpill, compile, register, subjects } from "./voxels.js";
import { BrickPatches, snapshotRouter } from "./voxel-patches.js";
import { writerSpec } from "./voxel-writer.js";
import { atlasLayout, atlasPixels, decodeVox, descriptor, dimensions, generatedPages, index, MIXED, OWNER, packCells, packDense, SLOT, tileCell, tileIndex } from "./voxel-bricks.js";

test("voxel subjects project depth, clip independently at the edges and reject ambiguous bindings", t => {
  globalThis.HTMLButtonElement = class {
    constructor(id) { this.id = id; this.type = "button"; this.style = {}; }
    toggleAttribute(name, value) { this[name] = value; }
  };
  t.after(() => { delete globalThis.HTMLButtonElement; });
  const left = { button: new HTMLButtonElement("left"), centre: [5,50,0], size: [20,40,10] };
  const right = { button: new HTMLButtonElement("right"), centre: [195,50,0], size: [20,40,10] };
  assert.throws(() => subjects([left, left]), /unique/);
  assert.throws(() => subjects([{ ...left, size: [2,0,4] }]), /positive/);
  assert.throws(() => subjects([{ ...left, centre: [1,2,NaN] }]), /finite/);
  const pass = subjects([left, right]);
  pass.draw({ canvas: { clientWidth: 200, clientHeight: 100 }, project: ([x,y,z]) => [x+z,y] });
  assert.deepEqual(left.button.style, { left: "0%", top: "30%", width: "10%", height: "40%" });
  assert.deepEqual(right.button.style, { left: "90%", top: "30%", width: "10%", height: "40%" });
  assert.equal(left.button.hidden || right.button.hidden, false);
});

test("blood spills arc, settle on the ground and clear on a settled graph step", () => {
  function sample(progress, seed = .25) {
    const boxes = [];
    bloodSpill(progress, seed, (x, y, z, width, height, landed) => boxes.push({ x, y, z, width, height, landed }));
    return boxes;
  }
  const burst = sample(.2);
  assert.ok(burst.length > 0 && burst.every(b => b.y > .6 && b.width === b.height && !b.landed));
  assert.ok(sample(.6).some(b => b.landed));
  const stains = sample(.8);
  assert.ok(stains.every(b => b.landed && b.y === b.height / 2 && b.width > b.height));
  sample(.95).forEach((b, i) => {
    assert.equal(b.x, stains[i].x);
    assert.equal(b.z, stains[i].z);
    assert.ok(b.width < stains[i].width);
  });
  for (const t of [-1, 0, 1, 2]) assert.deepEqual(sample(t), []);
  assert.deepEqual(sample(.2), burst);
  assert.notDeepEqual(sample(.2, .5), burst);
  assert.throws(() => sample(NaN), /finite/);
});

test("8 cubed maps bijectively to four by two slices, with adjacent channels", () => {
  const raw = new Uint8Array(1024);
  for (let i = 0; i < 512; i++) {
    const xyz = tileCell(i);
    assert.equal(tileIndex(...xyz), i);
    const offset = index(...xyz, [8,8,8]) * 2;
    raw[offset] = 1 + (i >> 8);
    raw[offset + 1] = i & 255;
  }
  const { data } = packDense(dimensions([8,8,8], 2), 2, raw);
  for (let i = 0; i < 512; i++) assert.equal((data[i*2]-1)*256 + data[i*2+1], i);
});

test("unsigned page descriptors leave material ids and the owner flag unambiguous", () => {
  for (const slot of [0, 255, 256, SLOT]) for (const owner of [0, 1]) {
    const word = descriptor(slot, owner);
    assert.equal(word, (new Uint32Array([word]))[0]);
    assert.ok(word & MIXED);
    assert.equal(+(!!(word & OWNER)), owner);
    assert.equal(word & SLOT, slot);
  }
  for (const bad of [-1, SLOT + 1, .1]) assert.throws(() => descriptor(bad), /slot/);
});

test("empty, uniform, duplicate and edge bricks classify without false-empty macrocells", () => {
  const size = [73,8,8], data = new Uint8Array(73*64);
  for (let i = 0; i < 64; i++) data.fill(2, i*73, i*73 + 8);
  data[8] = data[16] = 1; data[72] = 2;
  const result = packDense(dimensions(size), 2, data);
  assert.deepEqual([...result.pages], [2, descriptor(0), descriptor(0), 0,0,0,0,0,0,descriptor(1)]);
  assert.deepEqual([...result.macros], [1,0,1]);
  assert.equal(result.resident, 2);
  assert.equal(result.mixed, 3);
  assert.equal(result.uniform, 1);
  assert.throws(() => packDense(dimensions(size), 1, data), /palette/);
  const story = packDense(dimensions([8,8,8], 2), 1, new Uint8Array(1024).fill(1));
  assert.equal(story.pages[0], descriptor(0));
});

test("atlas respects integer formats, padded rows, dimensions and byte budgets", () => {
  const size = [64,8,8], data = new Uint8Array(4096);
  for (let i = 0; i < 8; i++) data[i*8] = i+1;
  const prepared = packDense(dimensions(size), 8, data);
  const layout = atlasLayout(prepared, 8, 64);
  const pixels = atlasPixels(prepared, layout);
  assert.deepEqual([layout.width,layout.height,pixels.length], [64,64,4096]);
  for (let i = 0; i < 8; i++) assert.equal(pixels[(i & 1)*32 + (i >> 1)*1024], i+1);
  assert.throws(() => atlasLayout(prepared, 9, 64), /MAX_TEXTURE_SIZE/);
  assert.throws(() => dimensions(size, 2, 512), /budget/);
  const small = dimensions(size, 1, prepared.tableBytes + 7*512);
  assert.throws(() => packDense(small, 8, data), /budget/);
  assert.throws(() => atlasLayout(small, 7, 64), /budget/);
  assert.equal(atlasLayout(small, 7, 256).bytes, 7 * 512);
});

const volume = { id: "route", size: [8,8,8], palette: { path: { color: "#72ffe2" } },
  source: { type: "cells", cells: [[2,3,4,"path"]] } };

test("compile adds a geometry-free child and composes native options without changing the source scene", () => {
  const base = { objects: [{ id: "model", position: [2,1,0], children: [] }] };
  const native = { draw() {} }, update = () => {};
  const result = compile({ scene: base, volumes: [{ ...volume, parent: "model", bind: { "position.z": "--rise" } }] },
    { pass: native, update });
  const scene = new Scene(result.scene);
  scene.sample(1, { values: { "--rise": 3 } });
  const node = scene.nodes.get("route");
  assert.equal(node.geometry, undefined);
  assert.deepEqual([...node.world.slice(12,15)], [2,1,3]);
  assert.deepEqual(base.objects[0].children, []);
  assert.deepEqual(result.options.passes, [result.passes[0], native]);
  assert.equal(result.options.update, update);
  assert.equal(result.estimates[0].maxMixed, 1);
  assert.deepEqual(result.bindings.route, { "position.z": "--rise" });
});

test("quality caps the shared viewport without changing storage or resampling the volume", () => {
  const low = { ...volume, render: { quality: "low", ao: true, shadows: true } };
  const high = { ...volume, id: "street", render: { quality: "high" } };
  const single = compile({ volumes: [low] });
  const both = compile({ volumes: [low, high] });
  assert.ok(single.options.maxRenderSize < 1920);
  assert.equal(both.options.maxRenderSize, undefined);
  assert.deepEqual(both.estimates.map(e => e.tier), ["low", "high"]);
  assert.equal(both.estimates[0].maxMixed, both.estimates[1].maxMixed);
  assert.deepEqual(single.scene.objects[0], both.scene.objects[0]);
});

test("semantic positions and their ancestors stay fixed under ambient defaults and targeted poses", () => {
  const parent = { id: "carrier", children: [] };
  const scene = { objects: [parent], ambient: { default: "sway" } };
  const child = { ...volume, parent: "carrier" };
  const compiled = compile({ scene, volumes: [child, { ...volume, id: "decoration", decorative: true }] });
  const model = new Scene(compiled.scene);
  const pose = { x: 1, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1, strength: 1 };
  model.sample(1, { ambient: { carrier: pose, route: pose, decoration: pose } });
  assert.equal(model.nodes.get("route").world[12], 0);
  assert.equal(model.nodes.get("decoration").world[12], 1);
  assert.equal(parent.ambient, undefined);
  parent.ambient = "breathe";
  assert.throws(() => compile({ scene, volumes: [child] }), /ambient parent/);
});

test("reject impossible declarations, untrusted programs and invalid channel data before starting a worker", () => {
  for (const [change, error] of [
    [{ size: [2,0,3] }, /size/], [{ size: [8,8,1025] }, /size/],
    [{ scale: [1,0,1] }, /transform/], [{ cellSize: Infinity }, /cellSize/],
    [{ scale: [1e38,1,1] }, /transform/], [{ scale: [1e-20,1e-20,1e-20] }, /transform/],
    [{ budget: 1024 }, /budget/], [{ channels: ["story","material"] }, /channels/],
    [{ bind: { "position.y": "t" } }, /--graph/], [{ bind: { boom: "--a" } }, /binding/],
    [{ bind: { sliceZ: { channel: "--cut", from: 1, to: -.5 } } }, /graph range/],
    [{ render: { quality: "adaptive" } }, /render/],
    [{ palette: {} }, /palette/], [{ palette: { path: { color: "#foo" } } }, /palette/],
    [{ source: { type: "cells", cells: [[8,0,0,1]] } }, /coordinates/],
    [{ source: { type: "cells", cells: [[1,0,0,2]] } }, /material/],
    [{ source: { type: "dense", size: [8,8,8], format: "RG8UI", data: new Uint8Array(512) } }, /dense/],
    [{ source: { type: "cells", cells: [], fragment: "void main(){}" } }, /fragment/],
    [{ render: { program: "bad" } }, /program/], [{ source: { type: "script" } }, /type/],
    [{ ambient: "sway" }, /decorative/], [{ parent: "absent" }, /parent/],
  ]) assert.throws(() => compile({ volumes: [{ ...volume, ...change }] }), error);
  assert.throws(() => packCells(dimensions([8,8,8]), 1, [1,0,0,1,0, 1,0,0,1,0]), /Duplicate/);
});

test("decode one bounded .vox model, rotating Z up into Y and rejecting malformed chunks", () => {
  const file = new ArrayBuffer(64), view = new DataView(file);
  const tag = (i, s) => new Uint8Array(file, i, 4).set(new TextEncoder().encode(s));
  const int = (i, n) => view.setUint32(i, n, true);
  tag(0,"VOX "); int(4,150); tag(8,"MAIN"); int(16,44);
  tag(20,"SIZE"); int(24,12); int(32,5); int(36,6); int(40,7);
  tag(44,"XYZI"); int(48,8); int(56,1);
  new Uint8Array(file, 60).set([2,1,3,4]);
  const layout = dimensions([5,7,6]);
  assert.equal(decodeVox(file,layout,4).data[tileIndex(2,3,4)], 4);
  assert.throws(() => decodeVox(file,layout,3), /material/);
  assert.throws(() => decodeVox(file,dimensions([5,6,7]),4), /SIZE/);
  assert.throws(() => decodeVox(file.slice(0,-1),layout,4), /length/);
  int(56,2);
  assert.throws(() => decodeVox(file,layout,4), /XYZI/);
});

test("snapshots fork shared slots, conservatively mark macros and rewind to the checkpoint", () => {
  const layout = dimensions([48,8,8]), data = new Uint8Array(48*64);
  data[0] = data[8] = 1;
  const base = packDense(layout, 2, data);
  const volume = { id: "field", maxPatches: 2 };
  const route = snapshotRouter([volume]);
  const state = new BrickPatches(base, atlasLayout(base, 3, 256), 2, 2);
  function apply(snapshot) {
    route(snapshot);
    if (!state.stage(volume.batch)) return false;
    state.publish(volume.batch);
    return true;
  }
  const brick = (x, data) => ({ volume: "field", coord: [x,0,0], data });
  const other = new Uint8Array(512);
  other[37] = 2;
  const first = { revision: 17, bricks: [brick(0, other), brick(5, new Uint8Array(512).fill(2))] };
  assert.equal(apply(first), true);
  assert.deepEqual([...state.pages], [descriptor(1),descriptor(0),0,0,0,2]);
  assert.equal(base.data[0], 1);
  assert.equal(state.resident, 2);
  assert.equal(state.uniform, 1);
  assert.deepEqual([...state.macros], [1,1]);
  assert.equal(apply({ revision: 17, bricks: [] }), false);
  assert.equal(apply({ state: { voxels: { revision: 18, bricks: [brick(1, new Uint8Array(512))] } } }), true);
  assert.deepEqual([...state.pages], [descriptor(0),0,0,0,0,0]);
  assert.equal(state.resident, 1);
  assert.equal(state.macros[1], 1);
  assert.equal(apply(first), true);
  assert.equal(state.pages[0], descriptor(1));
  assert.equal(apply({ state: { step: 2 } }), true, "model snapshot without state.voxels rewinds to base without throwing");
  assert.deepEqual(state.pages, base.pages);
  assert.equal(apply(first), true);
  assert.equal(apply(undefined), true);
  assert.deepEqual(state.pages, base.pages);
  assert.equal(state.mixed - state.resident, 1);
});

test("snapshot router selects direct, state.voxels and state.bricks patches while resetting unrelated state", () => {
  const layout = dimensions([16,8,8]), data = new Uint8Array(16*64);
  data[0] = 1;
  const base = packDense(layout, 2, data);
  const volume = { id: "field", maxPatches: 1 };
  const route = snapshotRouter([volume]);
  const state = new BrickPatches(base, atlasLayout(base, 2, 256), 1, 2);
  function apply(snapshot) {
    route(snapshot);
    if (!state.stage(volume.batch)) return false;
    state.publish(volume.batch);
    return true;
  }
  const override = new Uint8Array(512).fill(2);
  const brick = { volume: "field", coord: [1,0,0], data: override };

  // Direct patch shapes: { revision, bricks }, { voxels }, and invalid { bricks }.
  assert.equal(apply({ revision: 1, bricks: [brick] }), true);
  assert.deepEqual([...state.pages], [descriptor(0), 2]);
  assert.equal(apply({ voxels: { revision: 2, bricks: [] } }), true);
  assert.deepEqual(state.pages, base.pages);
  assert.equal(apply({ revision: 99, voxels: { revision: 3, bricks: [brick] } }), true);
  assert.deepEqual([...state.pages], [descriptor(0), 2]);
  assert.throws(() => route({ bricks: [brick] }), /revision/);

  // Nested state.voxels works even when outer snapshot has revision, and takes precedence over state.bricks.
  assert.equal(apply({ revision: 100, state: { voxels: { revision: 4, bricks: [] } } }), true);
  assert.deepEqual(state.pages, base.pages);
  assert.equal(apply({ state: { voxels: { revision: 5, bricks: [brick] }, revision: 6, bricks: [] } }), true);
  assert.deepEqual([...state.pages], [descriptor(0), 2]);
  assert.equal(apply({ state: { voxels: null } }), true);
  assert.deepEqual(state.pages, base.pages);

  // Nested state patch { state: { revision, bricks } } works with or without outer metadata; missing revision throws.
  assert.equal(apply({ state: { revision: 7, bricks: [brick] } }), true);
  assert.deepEqual([...state.pages], [descriptor(0), 2]);
  assert.equal(apply({ revision: 200, time: 1.5, state: { revision: 8, bricks: [] } }), true);
  assert.deepEqual(state.pages, base.pages);
  assert.equal(apply({ revision: 201, time: 2, state: { revision: 9, bricks: [brick] } }), true);
  assert.deepEqual([...state.pages], [descriptor(0), 2]);
  assert.throws(() => route({ state: { bricks: [brick] } }), /revision/);
  assert.throws(() => route({ revision: 202, state: { bricks: [brick] } }), /revision/);

  // Unrelated model state, empty objects, and nullish snapshots reset cleanly to base.
  for (const unrelated of [{ state: { count: 1 } }, { revision: 3, state: { count: 1 } }, null, {}]) {
    assert.equal(apply({ revision: 10, bricks: [brick] }), true);
    assert.deepEqual([...state.pages], [descriptor(0), 2]);
    assert.equal(apply(unrelated), true);
    assert.deepEqual(state.pages, base.pages);
  }
});

test("compiled voxel passes still route snapshots when callers replace options.update", () => {
  const compiled = compile({ volumes: [{ ...volume, id: "field", maxPatches: 1 }] });
  const overridden = { ...compiled.options, update() {} };
  assert.notEqual(overridden.update, compiled.options.update);
  // Even when compiled.options.update is never invoked, pass.before routes ctx.snapshot before uploading.
  assert.throws(
    () => overridden.passes[0].before({ snapshot: { revision: 1, bricks: [{ volume: "other", coord: [0, 0, 0], data: new Uint8Array(512) }] } }),
    /Unknown or immutable voxel volume other/,
  );
  assert.throws(
    () => overridden.passes[0].before({ snapshot: { state: { step: 1 } } }),
    /field: await prepare\(\) before rendering/,
  );
});

test("invalid snapshot data never publishes partial page state", () => {
  const base = packCells(dimensions([9,8,8]), 1, []);
  const volume = { id: "field", maxPatches: 2 }, route = snapshotRouter([volume]);
  const state = new BrickPatches(base, atlasLayout(base, 2, 256), 2, 1);
  const brick = { volume: "field", coord: [0,0,0], data: new Uint8Array(512).fill(1) };
  for (const [i, bad] of [[brick,brick], [{ ...brick, coord: [2,0,0] }], [{ ...brick, data: new Uint8Array(511) }],
    [{ ...brick, coord: [1,0,0] }], [{ ...brick, data: new Uint8Array(512).fill(2) }]].entries()) {
    route({ revision: i, bricks: bad });
    assert.throws(() => state.stage(volume.batch), /brick|palette|outside/);
    assert.deepEqual(state.pages, base.pages);
  }
  assert.throws(() => route({ revision: 6, bricks: [brick,brick,brick] }), /maxPatches/);
  assert.throws(() => route({ revision: 7, bricks: [{ ...brick, volume: "bad" }] }), /Unknown/);
  assert.throws(() => route({ revision: -1, bricks: [] }), /revision/);
  assert.throws(() => compile({ volumes: [{ id: "field", size: [8,8,8], maxPatches: 2 }] }), /maxPatches/);
});

test("named writer programs validate finite typed parameters and sparse candidates before allocation", () => {
  const city = { type: "generator", program: "city", seed: 42, params: { pitch: 8, width: 6, height: 7, risk: .5 },
    bricks: [[0,0,0],[5,0,0]] };
  const layout = dimensions([48,8,8]);
  const one = writerSpec(city, layout, 3);
  assert.deepEqual(one, writerSpec(structuredClone(city), layout, 3));
  const packed = generatedPages(layout, one.candidates);
  assert.deepEqual([...packed.pages], [descriptor(0),0,0,0,0,descriptor(1)]);
  assert.deepEqual([...packed.macros], [1,1]);
  assert.throws(() => generatedPages(layout, [0,0]), /duplicate/);
  for (const change of [{ seed: NaN }, { seed: -1 }, { seed: 2**32 }, { seed: .3 }, { params: { width: Infinity } },
    { params: { width: 4.00000001 } }, { params: { risk: 1.00000001 } },
    { params: { width: 18, pitch: 14 } }, { program: "void main() {}" }, { fragment: "bad" }, { params: { source: 0 } },
    { bricks: [[6,0,0]] }]) assert.throws(() => writerSpec({ ...city, ...change }, layout, 3));
  assert.throws(() => register("untrusted", "https://example.com/paint.glsl"), /same-origin/);
  assert.throws(() => writerSpec({ program: "replace", params: { to: 4 } }, layout, 3, true), /replacement/);
  const spec = { ...volume, size: layout.size, source: city, palette: {
    wall: { color: "#114466" }, roof: { color: "#114488" }, high: { color: "#1144ff" },
  }, maxPatches: 1, budget: 3500 };
  assert.throws(() => compile({ volumes: [{ ...spec, source: { ...city, bricks: [[0,0,0],[0,0,0]] } }] }),
    /Duplicate generator brick/);
  assert.equal(compile({ volumes: [spec] }).estimates[0].atlases, 1);
  assert.throws(() => compile({ volumes: [{ ...spec, editable: true }] }), /budget/);
});
