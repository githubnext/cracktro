import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { renderCatalog } from "../shaders/catalog.mjs";
import { compileGraph } from "./shader-graph.js";
import { prepareShader } from "./shader-program.js";
import { slideLoopDocuments } from "./loop.js";
import { createRuntime } from "./worker/runtime.js";

test("published shader catalog matches the registries; regenerate with node shaders/catalog.mjs", () => {
  assert.equal(readFileSync(new URL("../shaders/catalog.md", import.meta.url), "utf8").replaceAll("\r\n", "\n"), renderCatalog());
});

test("a typed DAG emits one assignment per shared node, independent of map order", () => {
  const nodes = {
    point: { op: "uv" }, r: { op: "distance", inputs: ["point", [.5, .5]] },
    color: { op: "gradient", inputs: ["r", "#002233", "$ink"] },
    fade: { op: "opacity", inputs: ["color", "r"] },
  };
  const compile = nodes => compileGraph({ graph: { nodes, output: "fade" }, params: { ink: "#fffaff" } });
  const { fragment, lines } = compile(nodes);
  assert.equal(compile(Object.fromEntries(Object.entries(nodes).reverse())).fragment, fragment);
  assert.equal(fragment.match(/distance\(/g).length, 1);
  assert.doesNotMatch(fragment, /stripes|u_time|ink/);
  const line = Object.keys(lines.fragment).find(key => lines.fragment[key] === "r");
  assert.match(fragment.split("\n")[line-1], /distance/);
});

test("diagnostics reject invalid, executable, oversized and cyclic descriptions before GL", async () => {
  const graph = (op, ...inputs) => ({ nodes: { x: { op, inputs } }, output: "x" });
  const chain = { x: { op: "uv" } };
  for (let i = 0; i < 17; i++) chain[`n${i}`] = { op: "abs", inputs: [i ? `n${i-1}` : 0] };
  for (const [spec, error] of [
    [{ shader: "constructor" }, /Unknown shader preset/],
    [{ shader: "pulse", params: { pulse: 1 } }, /pulse.*field/],
    [{ shader: "heatmap", bind: { center: "--x" } }, /float parameter/],
    [{ shader: "flow", params: { direction: [0,0] } }, /nonzero/],
    [{ shader: "flow", params: { speed: NaN } }, /speed/],
    [{ shader: "flow", bind: { intensity: "t+1" } }, /graph-channel/],
    [{ shader: "reveal", bind: { alpha: "--alpha" } }, /unknown parameter/],
    [{ shader: graph("toString") }, /unknown operation/],
    [{ shader: graph("sin", "x") }, /cycle/],
    [{ shader: graph("distance", [1,2]) }, /expected 2 inputs/],
    [{ shader: graph("distance", 2, [0,0]) }, /expected vec2/],
    [{ shader: graph("gradient", "0.); discard;", [1,2,3], [0,0,0]) }, /unknown node/],
    [{ shader: graph("sin", Infinity) }, /finite/],
    [{ shader: graph("uv") }, /expected vec3 or vec4/],
    [{ shader: { nodes: chain, output: "n16" } }, /maximum depth/],
    [{ shader: { nodes: Object.fromEntries(Array.from({ length: 65 }, (_, i) => [`n${i}`, {}])), output: "n0" } }, /maximum 64/],
  ]) await assert.rejects(prepareShader(spec), error);
});

test("applied track values and absolute seconds bind without a second clock", async () => {
  const { graph, tracks } = slideLoopDocuments({ cues: { load: { duration: 1000 } } });
  const runtime = createRuntime();
  assert.equal(runtime.load(graph, tracks), null);
  const effect = await prepareShader({ shader: "flow", bind: { intensity: "--load" } });
  function seek(t) {
    const { slots, values } = runtime.sampleAt(t);
    const frame = { t, values: Object.fromEntries(slots.map(s => [s.prop, values[s.slot]])) };
    const inputs = new Map();
    effect.apply(inputs, frame, 800, 400);
    return inputs;
  }
  const first = seek(.75);
  assert.equal(first.get(effect.names.intensity), .75);
  assert.equal(first.get("u_time"), .75);
  seek(0); seek(.25); seek(.5);
  assert.deepEqual(seek(.75), first);
  assert.throws(() => effect.apply(new Map(), { values: {} }), /unknown graph channel --load/);
  assert.throws(() => effect.apply(new Map(), { values: { "--load": 2 } }), /intensity/);
});
