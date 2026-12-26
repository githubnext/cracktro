// node --expose-gc visualizations/benchmark.mjs
import { createRequire } from "node:module";
import Sim from "../engine/sim.js";
import Viz from "../engine/viz.js";
import studies from "./examples/studies.mjs";

if (!global.gc) throw new Error("Run with node --expose-gc for retained-heap measurements");
const require = createRequire(import.meta.url);
const random = Sim.statistics.stream(91, "visualization-benchmark");
const cases = studies.map(({ engine, control, views }) =>
  [engine, "lab", views(control[4]).map(view => view.config)]);
cases.push(
  ["plot", "5000 observations", [{ view: "violin", bandwidth: .05,
    data: Array.from({ length: 5000 }, (_, i) => ({ id: String(i), value: random() })) }]],
  ["matrix", "72 x 32 profiles", [{ kind: "correlation", order: "cluster",
    vectors: Array.from({ length: 72 }, () => Array.from({ length: 32 }, random)) }]],
  ["dynamics", "35 x 35 basin", [{ view: "basins", model: "duffing", grid: 35, steps: 320 }]],
);

function measure(engine, workload, configs) {
  if (!Viz.engines.includes(engine)) throw new Error(`Unknown engine: ${engine}`);
  const { layout } = require(`../engine/${engine === "plot" ? "plot" : `viz-${engine}`}.js`);
  const run = () => configs.map(config => layout(config));
  const scenes = run().map(Viz.validate);
  const marks = scenes.reduce((total, scene) => total + scene.marks.length, 0);
  const geometryBytes = Buffer.byteLength(JSON.stringify(scenes.map(({ width, height, summary, marks }) =>
    ({ width, height, summary, marks }))));
  const timings = Array.from({ length: 7 }, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  }).sort((a,b) => a - b);
  // Retain several complete results across collection. Small deltas include V8 noise.
  const copies = marks > 1000 ? 3 : 12;
  global.gc();
  const before = process.memoryUsage().heapUsed;
  const retained = Array.from({ length: copies }, run);
  global.gc();
  const heapDeltaBytes = Math.round((process.memoryUsage().heapUsed - before) / retained.length);
  return { engine, workload, medianMs: +timings[3].toFixed(3), marks, geometryBytes, heapDeltaBytes };
}

for (const args of cases) console.log(JSON.stringify(measure(...args)));
