import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { graphDocuments } from "./animation.js";
import { createRuntime } from "./worker/runtime.js";

const { Scene, Renderer } = createRequire(import.meta.url)("./cracktro3d.js");
const close = (x, y) => assert.ok(Math.abs(x-y) < 1e-5, `${x} != ${y}`);

function passCanvas(events) {
  const gl = new Proxy({
    depthMask(value) { this.write = value; },
    clear() { events.push("clear"); },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  return { width: 10, height: 10, getContext: () => gl };
}

test("passes bracket meshes in order, isolate callbacks and unwind once, including legacy draw", () => {
  const log = [], canvas = passCanvas(log), sample = { t: 1 };
  function callback(name) {
    return function (renderer, frame) {
      assert.equal(renderer.gl.write, true);
      if (name === "before" || name === "after") assert.equal(frame, sample);
      renderer.gl.depthMask(false);
      log.push(`${this.id}:${name}`);
    };
  }
  const first = { id: 1, setup: callback("setup"), before: callback("before"), after: callback("after"), dispose: callback("dispose") };
  const second = { ...first, id: 2, after: undefined, draw: callback("after") };
  const renderer = new Renderer(canvas, new Scene(), { passes: [first, second] });
  renderer.render(sample);
  renderer.dispose();
  renderer.dispose();
  assert.deepEqual(log, ["1:setup", "2:setup", "clear", "1:before", "2:before", "1:after", "2:after", "2:dispose", "1:dispose"]);
  assert.equal(renderer.gl.write, true);
});

test("partial setup unwinds only started passes and preserves both setup and disposal failures", () => {
  const log = [], canvas = passCanvas(log);
  assert.throws(() => new Renderer(canvas, new Scene(), { passes: [
    { dispose({ gl }) { assert.equal(gl.write, true); log.push("first"); } },
    { setup({ gl }) { gl.depthMask(false); throw Error("setup"); },
      dispose({ gl }) { assert.equal(gl.write, true); log.push("second"); gl.depthMask(false); throw Error("cleanup"); } },
    { dispose() { log.push("unused"); } },
  ] }), e => e.cause.message === "setup" && e.errors[1].message === "cleanup");
  assert.deepEqual(log, ["second", "first"]);
  assert.equal(canvas.getContext().write, true);
});

test("a thrown draw stops the frame and leaves the renderer reset", () => {
  for (const key of ["before", "after", "draw"]) {
    const events = [], canvas = passCanvas(events);
    const renderer = new Renderer(canvas, new Scene(), { pass: {
      [key]({ gl }) { gl.depthMask(false); throw Error("stop"); },
    } });
    assert.throws(() => renderer.render(), /stop/);
    assert.equal(renderer.gl.write, true);
    renderer.dispose();
  }
});

test("parent TRS, visibility, perspective and pole-safe orthographic look-at", () => {
  const scene = new Scene({ camera: { position: [0,0,5], fov: 90 }, objects: [
    { id: "group", position: [1,2,3], rotation: [0,0,Math.PI/2], scale: [2,3,1], children: [
      { id: "child", position: [1,1,0] },
    ] },
  ] });
  const child = scene.nodes.get("child");
  const other = scene.add({ id: "other" }, "group");
  assert.equal(child.geometry, other.geometry);
  assert.equal(child.material, other.material);
  scene.sample(2);
  close(child.world[12], -2);
  close(child.world[13], 4);
  close(child.world[14], 3);
  const screen = { camera: scene.camera, canvas: { clientWidth: 200, clientHeight: 100 } };
  const project = point => Renderer.prototype.project.call(screen, point);
  assert.deepEqual(project([5,0,0]), [150,50]);
  assert.equal(project([0,0,6]), null);
  scene.nodes.get("group").visible = 0;
  Object.assign(scene.camera, { type: "orthographic", position: [0,5,0], height: 4 });
  scene.sample(2);
  assert.equal(child.shown, false);
  assert.deepEqual(project([2,0,1]), [150,75]);
});

test("icon planes inherit transforms, visibility and bound color without changing ordinary planes", () => {
  const scene = new Scene({ objects: [{ id: "rack", position: [2,0,0], children: [
    { id: "label", icon: "infra.server", position: [1,0,0], bind: { "color.g": "--load" } },
    { id: "panel", geometry: "plane" },
  ] }] });
  scene.sample(1, { values: { "--load": .4 } });
  const label = scene.nodes.get("label"), panel = scene.nodes.get("panel");
  assert.equal(label.geometry, panel.geometry);
  assert.equal(label.billboard, true);
  assert.equal(panel.material.program, "lit");
  close(label.world[12], 3);
  close(label.color[1], .4);
  scene.nodes.get("rack").visible = 0;
  scene.sample(1);
  assert.equal(label.shown, false);
  for (const spec of [{ icon: {} }, { icon: "infra.server", geometry: "box" },
    { icon: "infra.server", material: "lit" }, { billboard: true }, { icon: "infra.server", state: {} }])
    assert.throws(() => scene.add({ id: "bad", ...spec }), /bad: .*icon/);
});

test("exploded local anchors and illustration controls seek with their parent and camera", () => {
  const scene = new Scene({
    camera: { type: "orthographic", height: 4, position: [0,0,5], bind: { "position.x": "--orbit" } },
    materials: { pencil: { illustration: { brush: "graphite", hatch: "crosshatch" } } },
    objects: [{ id: "assembly", rotation: [0,0,Math.PI/2], children: [
      { id: "axle", material: "pencil", position: [0,1,0], scale: [2,1,1], explode: [2,0,0],
        bind: { explosion: "--open", "illustration.mode": "--mode", "illustration.hidden": "--xray" } },
      { id: "washer", material: "pencil" },
    ] }],
  });
  const renderer = Object.create(Renderer.prototype);
  Object.assign(renderer, { scene, camera: scene.camera, canvas: { clientWidth: 200, clientHeight: 100 } });
  const sample = { values: { "--open": .5, "--mode": 1.5, "--xray": .25 } };
  const anchor = () => renderer.anchor("axle", [.25,0,0]);
  scene.sample(2, sample);
  const point = anchor();
  close(point[0], 75);
  close(point[1], 12.5);
  const axle = scene.nodes.get("axle");
  assert.equal(axle.illustration.mode, 1.5);
  assert.equal(axle.illustration.hidden, .25);
  assert.equal(scene.nodes.get("washer").illustration.mode, 1);
  scene.sample(2, { values: { "--orbit": 5 } });
  assert.notDeepEqual(anchor(), point);
  assert.equal(axle.illustration.mode, 1);
  assert.equal(axle.illustration.hidden, 0);
  assert.equal(axle.position[0], 0);
  scene.sample(2, sample);
  assert.deepEqual(anchor(), point);
  scene.nodes.get("assembly").visible = 0;
  scene.sample(2, sample);
  assert.equal(anchor(), null);
});

test("real track and expression samples bind without carrying state across seeks", () => {
  const { graph, tracks } = graphDocuments({
    signals: { move: "track:x", pulse: "cos(t)", lit: "t" },
    tracks: { version: 1, bpm: 60, rowsPerBeat: 1, tracks: {
      x: [{ row: 0, value: 0, interp: "linear" }, { row: 2, value: 4 }],
    } },
  });
  const runtime = createRuntime();
  assert.equal(runtime.load(graph, tracks), null);
  const scene = new Scene({
    camera: { bind: { "position.x": "--move", "target.y": "--pulse" } },
    materials: { wave: { program: "custom", uniforms: { gain: 1 } } },
    objects: [{ id: "mark", material: "wave", bind: {
      "position.x": "--move", "rotation.z": "--move", "scale.y": "--pulse", visible: "--lit",
      "uniforms.gain": "--move", opacity: "--pulse", "color.b": "--pulse",
    } }],
  });
  const mark = scene.nodes.get("mark");
  function seek(t) {
    const { slots, values } = runtime.sampleAt(t);
    const sample = Object.freeze({ t, values: Object.freeze(Object.fromEntries(slots.map(s => [s.prop, values[s.slot]]))) });
    scene.sample(1, sample);
    return [...mark.world, ...scene.camera.viewProjection, ...mark.color, mark.opacity, mark.uniforms.gain, mark.shown];
  }
  const first = seek(.5);
  close(scene.camera.position[0], 1);
  close(scene.camera.target[1], Math.cos(.5));
  close(mark.opacity, Math.cos(.5));
  close(mark.color[2], Math.cos(.5));
  close(mark.world[12], 1);
  close(mark.uniforms.gain, 1);
  seek(2);
  seek(0);
  assert.equal(mark.shown, false);
  assert.deepEqual(seek(.5), first);
  scene.sample(1, { values: {} });
  assert.equal(mark.position[0], 0);
  assert.equal(mark.uniforms.gain, 1);
  assert.throws(() => scene.sample(1, { values: { "--move": Infinity } }), /--move/);
});

test("validate scene data before drawing and diagnose the offending resource", () => {
  const triangle = [0,0,0, 1,0,0, 0,1,0];
  for (const [spec, error] of [
    [{ objects: [{ id: "x", children: [{ id: "x" }] }] }, /duplicate id x/],
    [{ objects: [{ id: "x", geometry: "missing" }] }, /x: unknown geometry missing/],
    [{ objects: [{ id: "x", material: "toString" }] }, /x: unknown material/],
    [{ objects: [{ id: "x", scale: [NaN,0,1] }] }, /x.scale/],
    [{ objects: [{ id: "x", position: [0,,1] }] }, /x.position/],
    [{ objects: [{ id: "x", bind: { "__proto__.a": "--x" } }] }, /invalid binding/],
    [{ camera: { far: -1 } }, /camera/],
    [{ geometries: { edge: { mode: "lines", positions: triangle } } }, /edge/],
    [{ geometries: { bad: { positions: triangle, indices: [0,1,3] } } }, /bad.indices/],
    [{ geometries: { bad: { positions: triangle, normals: [0,1,0] } } }, /bad.normals/],
    [{ geometries: { bad: { positions: [1,2,Infinity] } } }, /bad.positions/],
    [{ geometries: { bad: { positions: triangle, indices: [0,,2] } } }, /bad.indices/],
    [{ materials: { bad: { uniforms: { u: NaN } } } }, /bad.uniforms.u/],
    [{ materials: { bad: { fragment: "void main() {}" } } }, /unknown field fragment/],
    [{ materials: { bad: { illustration: { brush: "random" } } } }, /bad.illustration/],
    [{ materials: { bad: { illustration: { density: 0 } } } }, /bad.illustration/],
    [{ materials: { bad: { illustration: {}, blend: true } } }, /opaque/],
    [{ materials: { pen: { illustration: {} } }, objects: [{ id: "x", material: "pen", geometry: "points" }] }, /x: .*triangle/],
    [{ objects: [{ id: "x", explode: [1,2] }] }, /x.explode/],
    [{ objects: [{ id: "x", bind: { "illustration.mode": "--mode" } }] }, /invalid binding/],
    [{ pass: { draw() {} } }, /unknown field pass/],
  ]) assert.throws(() => new Scene(spec), error);
});

test("a snapshot writes instance TRS, tint and dynamic particles into stable typed storage", () => {
  const scene = new Scene({ objects: [{ id: "row", instances: 3 }, { id: "dust", geometry: "points" }] });
  const row = scene.nodes.get("row"), dust = scene.nodes.get("dust").geometry;
  const storage = row.instances;
  function update(scene, frame, { state }) {
    row.count = state.length;
    state.forEach((x, i) => row.instance(i, [x,0,0], [0,1,0], [2,1,1]));
    dust.positions[0] = state[0];
    dust.version++;
  }
  for (const state of [[1,2], [3], [1,2]]) scene.sample(1, undefined, { state }, update);
  assert.equal(row.instances, storage);
  assert.equal(row.count, 2);
  assert.equal(storage[19], 2);
  assert.deepEqual([...storage.slice(31,38)], [2,0,0,1,0,1,0]);
  assert.equal(dust.positions[0], 1);
  assert.throws(() => row.instance(3, [0,0,0]), /capacity/);
  const before = storage.slice();
  assert.throws(() => row.instance(0, [9,0,0], [1,0,0,0]), /row.*instance/);
  assert.throws(() => row.instance(0, [9,0,0], [1,0]), /row.*instance/);
  assert.throws(() => row.instance(0, [9,Infinity,0]), /row.*instance/);
  assert.deepEqual(storage, before);
});

test("instance counts are checked after updates, including hidden nodes", () => {
  const scene = new Scene({ objects: [{ id: "marks", instances: 2, visible: false }] });
  const marks = scene.nodes.get("marks");
  assert.throws(() => scene.sample(1, undefined, {}, () => {
    marks.count = 3;
  }), /marks: count 3 outside instance capacity 2/);
  assert.throws(() => scene.sample(1, undefined, {}, () => {
    marks.count = -1;
  }), /marks: count -1 outside instance capacity 2/);
});
