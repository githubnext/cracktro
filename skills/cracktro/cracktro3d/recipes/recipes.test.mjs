import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseVisualization, SPATIAL_RECIPES } from "../../build/visualization.js";
import { Scene } from "../../engine/cracktro3d.js";
import { checkSpatialSlides } from "../../story/check.mjs";

const endpoints = {
  "hidden-depth-reveal"({ camera, nodes }) {
    assert.equal(nodes.size, 27);
    assert.ok(camera.position[0] > 0 && camera.position[1] > 0);
  },
  "exploded-assembly"({ nodes }) {
    const plates = [-1, 0, 1].map(i => nodes.get(`plate${i}`));
    assert.ok(plates.every(p => Math.abs(p.position[1]) < nodes.get("pin").scale[1] / 2));
    assert.ok(plates[2].position[1] - plates[0].position[1] > 3);
  },
  "cutaway-peel"({ nodes }) {
    const cover = nodes.get("cover"), gate = nodes.get("gate");
    assert.ok(cover.position[1] - cover.scale[1] / 2 > gate.position[1] + gate.scale[1] / 2);
    assert.ok(nodes.get("parcel2").position[0] < gate.position[0]);
  },
  "guided-spatial-tour"({ camera, nodes }, start) {
    assert.deepEqual(camera.position, start.position);
    assert.deepEqual(camera.target, start.target);
    assert.notDeepEqual(nodes.get("part2").color, nodes.get("part1").color);
  },
  "concrete-scale"({ nodes, camera }, start) {
    assert.equal(nodes.get("servers").count, 48);
    assert.ok(camera.position[2] > start.position[2]);
  },
  "spatial-process"({ nodes }) {
    const parcel = nodes.get("parcel");
    assert.ok(parcel.position[0] > nodes.get("track").scale[0] / 2);
    assert.ok(parcel.position[1] > nodes.get("bridge").position[1]);
  },
  "data-diorama"({ nodes }) {
    assert.equal(nodes.get("people").count, 6);
    assert.ok(nodes.get("gate").position[0] > nodes.get("hall").scale[0] / 2);
  },
  "planar-spatial-morph"({ camera, nodes }) {
    assert.equal(camera.position[1], 0);
    assert.deepEqual([2, 4, 6].map(i => nodes.get(`cell${i}`).scale[1]), [4, 2, 4]);
  },
};

function checkProjection({ scene, update }) {
  const cells = [...scene.nodes.values()].map(node => ({ node, x: node.position[0] }));
  const pose = (tilt, rise, project) => {
    const values = { "--reveal-1": tilt, "--reveal-2": rise, "--reveal-3": project };
    scene.sample(1.375, { values }, null, update);
    assert.equal(scene.nodes.size, cells.length);
    for (const { node, x } of cells) {
      assert.equal(scene.nodes.get(node.id), node);
      assert.equal(node.position[0], x);
    }
  };
  pose(1, 0, 0);
  const held = scene.camera.viewProjection.slice();
  for (const channels of [[1, .5, 0], [.8, .6, .1], [1, 1, 0], [.75, .5, .25], [1, 0, 0]]) {
    pose(...channels);
    assert.deepEqual(scene.camera.viewProjection, held, "camera moved during extrusion");
  }
  pose(1, 1, 1);
  pose(0, 0, 0);
}

for (const id of SPATIAL_RECIPES) test(`${id}: the documented scene resolves to the stated relationship`, async t => {
  const source = new URL(`deck/${id}.js`, import.meta.url);
  const card = readFileSync(new URL(`${id}.md`, import.meta.url), "utf8");
  assert.equal(card.match(/```js\n([\s\S]*?)```/)[1], readFileSync(source, "utf8"));
  const story = { id, ...JSON.parse(card.match(/```json\n([\s\S]*?)```/)[1]) };
  const fields = card.match(/```text\n([\s\S]*?)```/)[1].trim().split("\n");
  const visualization = parseVisualization(fields.map((text, index) => ({ text, index })),
    { heading: id, index: 0, fail: (_, message) => assert.fail(message) });
  assert.ok(visualization.techniques.includes(`3d:${id}`));
  assert.deepEqual(checkSpatialSlides([{ story }], [{ id, visualization }]), []);
  let slide;
  globalThis.CracktroDeck = {
    slide(spec) { slide = spec; },
    scene3D(el, spec, { update }) { return { scene: new Scene(spec), update }; },
  };
  t.after(() => { delete globalThis.CracktroDeck; });
  await import(source);
  let steps;
  const { scene, update } = slide.build({ plate(h, topic, title, description, beats) {
    assert.equal(description, story.spatial.description);
    steps = beats.length - 1;
    return { mount: view => view };
  } });
  const sample = step => {
    const values = Object.fromEntries(Array.from({ length: steps }, (_, i) => [`--reveal-${i + 1}`, Number(i < step)]));
    scene.sample(1.375, { values }, null, update);
  };
  sample(0);
  const start = { position: scene.camera.position.slice(), target: scene.camera.target.slice() };
  if (id === "planar-spatial-morph") checkProjection({ scene, update });
  sample(steps);
  endpoints[id](scene, start);
  sample(0);
  assert.deepEqual(scene.camera.position, start.position);
  assert.deepEqual(scene.camera.target, start.target);
});
