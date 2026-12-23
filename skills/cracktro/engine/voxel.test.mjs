import assert from "node:assert/strict";
import { test } from "node:test";
import V from "./voxel.js";

const layer = capacity => ({ id: "layer", instances: new Float32Array(capacity * 19), count: 0, version: 0 });
const centres = node => Array.from({ length: node.count }, (_, i) => [...node.instances.slice(i * 19 + 12, i * 19 + 15)].map(v => Math.round(v * 1000) / 1000));

test("a brush places boxes around its heading, scale and tilt", () => {
  const node = layer(8), brush = new V.Brush(node), red = V.rgb("#ff0000");
  brush.begin().at(10, 1, 20, 0, 2).box(1, 2, 3, 1, 1, 1, red);
  brush.at(10, 1, 20, Math.PI / 2, 2).box(1, 2, 3, 1, 1, 1, red);
  brush.at(0, 0, 0, 0, 1, Math.PI / 2).box(0, 2, 0, 1, 1, 1, red);
  brush.end();
  assert.deepEqual(centres(node), [[12, 5, 26], [16, 5, 18], [0, 0, 2]]);
  assert.deepEqual([...node.instances.slice(16, 19)], [1, 0, 0]);
  assert.equal(node.version, 1);
  brush.begin().end();
  assert.equal(node.count, 0, "an empty repaint clears the layer");
});

test("a full layer keeps its boxes and says once how many it dropped", t => {
  const warn = t.mock.method(console, "warn", () => {});
  const node = layer(2), brush = new V.Brush(node);
  for (let pass = 0; pass < 2; pass++) {
    brush.begin();
    for (let i = 0; i < 5; i++) brush.box(i, 0, 0, 1, 1, 1, [1, 1, 1]);
    brush.end();
  }
  assert.equal(node.count, 2);
  assert.equal(warn.mock.callCount(), 1);
  assert.match(warn.mock.calls[0].arguments[0], /"layer" dropped 3 boxes; raise its capacity above 2/);
});

test("every glyph is a distinct 5 x 7 cell and unknown characters stay visible", () => {
  const printed = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-:'/+%"].map(letter => V.glyph(letter));
  for (const rows of printed) assert.ok(rows.length === 7 && rows.every(row => /^[01]{5}$/.test(row)));
  assert.equal(new Set(printed.map(String)).size, printed.length);
  assert.deepEqual(V.glyph("é"), V.glyph("€"));
  assert.match(V.glyph("é").join(""), /1/);
  assert.deepEqual(V.glyph("a"), V.glyph("A"));
  assert.doesNotMatch(V.glyph(" ").join(""), /1/);
});

test("text is centred on its point", () => {
  const node = layer(400), brush = new V.Brush(node);
  brush.begin().text("HOH", 5, 1, 0).end();
  const xs = centres(node).map(([x]) => x);
  assert.equal((Math.min(...xs) + Math.max(...xs)) / 2, 5);
});

test("terrain fills from the surface to the base and never inverts below it", () => {
  const node = layer(8), brush = new V.Brush(node);
  brush.begin();
  V.terrain(brush, { x0: 0, x1: 2, z0: 0, z1: 1, base: 0, heightAt: x => x < 1 ? 3 : .2 });
  brush.end();
  assert.equal(node.count, 3, "a cell lower than its base draws only the cap");
  assert.ok([0, 1, 2].every(i => node.instances[i * 19 + 5] > 0));
});

test("blended lights meet both presets and reject unknown names", () => {
  const close = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-12));
  for (const key of ["sun", "low", "fog", "dir"]) {
    close(V.blendLight("noon", "night", 0)[key], V.lights.noon[key]);
    close(V.blendLight("noon", V.lights.night, 1)[key], V.lights.night[key]);
  }
  assert.throws(() => V.blendLight("noon", "midnight", .5), /unknown light midnight; choose from rain/);
  assert.throws(() => V.rgb("red"), /expected #rrggbb/);
});
