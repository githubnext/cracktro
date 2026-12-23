import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { slideLoopDocuments } from "../../engine/loop.js";
import { createRuntime } from "../../engine/worker/runtime.js";

const { Scene } = createRequire(import.meta.url)("../../engine/cracktro3d.js");

test("the 3D showcase lights the turn, separates three readable grids, and rewinds", async () => {
  let module;
  let sampleScene;
  let step;
  globalThis.window = {
    CracktroDeck: {
      slide(value) { module = value; },
      scene3D(el, spec, { update }) {
        const scene = new Scene(spec);
        sampleScene = frame => {
          scene.sample(16 / 9, frame, null, update);
          return scene;
        };
        return {};
      },
    },
  };
  try {
    await import("./feature-cracktro3d.js");
    const element = (tag, attrs, ...children) => ({
      tag, attrs, children, setAttribute(name, value) { attrs[name] = value; },
    });
    const slide = module.build({
      h: element, s: element,
      steps(el, count, { onStep }) { step = onStep; return {}; },
    });
    const { graph, tracks } = slideLoopDocuments(slide.graph);
    const runtime = createRuntime();
    assert.equal(runtime.load(graph, tracks), null);
    const sample = (t, starts) => {
      runtime.input("steps", starts);
      const { slots, values } = runtime.sampleAt(t);
      return sampleScene({ values: Object.fromEntries(slots.map(s => [s.prop, values[s.slot]])) });
    };

    const scene = sample(0, []);
    const { nodes, camera } = scene;
    const face = [...nodes.get("cube0-4").world];
    const faceCamera = [...camera.viewProjection];
    const green = nodes.get("cube0-4").color[0];
    assert.equal([...nodes.keys()].filter(id => id.startsWith("cube")).length, 27);
    const duration = slide.graph.stepMs / 1000;
    sample(duration / 2, [0]);
    assert.notDeepEqual([...nodes.get("cube0-4").world], face);
    assert.notDeepEqual([...camera.viewProjection], faceCamera);
    assert.ok(nodes.get("cube0-4").color[0] > green);

    sample(duration, [0]);
    const tilted = [...nodes.get("cube0-4").world];
    const tiltedCamera = [...camera.viewProjection];
    const distance = () => Math.hypot(...camera.position.map((v, i) => v - camera.target[i]));
    const closeup = distance();
    sample(2 * duration, [0, duration]);
    assert.ok(distance() > closeup);
    const rows = [0, 1, 2].map(i => {
      const ys = Array.from({ length: 9 }, (_, j) => nodes.get(`cube${i}-${j}`).world[13]);
      return [Math.min(...ys), Math.max(...ys)];
    });
    assert.ok(rows[0][0] > rows[1][1] && rows[1][0] > rows[2][1]);
    step(2);
    const figure = slide.el.children.find(node => node.attrs.role === "img");
    const planes = figure.children[0].children[0];
    assert.equal(new Set(planes.map(plane => plane.attrs.transform)).size, 3);
    assert.ok(planes.every(plane => plane.children[0].length === 9));

    sample(3 * duration, [0]);
    assert.deepEqual([...nodes.get("cube0-4").world], tilted);
    assert.deepEqual([...camera.viewProjection], tiltedCamera);
    sample(3 * duration, []);
    assert.deepEqual([...nodes.get("cube0-4").world], face);
    assert.deepEqual([...camera.viewProjection], faceCamera);
    assert.equal(nodes.get("cube0-4").color[0], green);
  } finally {
    delete globalThis.window;
  }
});
