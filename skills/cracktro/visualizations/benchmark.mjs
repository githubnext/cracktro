// node --expose-gc visualizations/benchmark.mjs
import Sim from "../engine/sim.js";
import Viz from "../engine/viz.js";
import studies from "./examples/studies.mjs";

if (!global.gc) throw new Error("Run with node --expose-gc for retained-heap measurements");
const random = Sim.statistics.stream(91, "visualization-benchmark");
const cases = studies.map(({ engine, control, views }) =>
  [engine, "lab", views(control[4]).map(view => view.config)]);
cases.push(
  ["plot", "5000 observations", [{ view: "violin", bandwidth: .05,
    data: Array.from({ length: 5000 }, (_, i) => ({ id: String(i), value: random() })) }]],
  ["matrix", "72 x 32 profiles", [{ kind: "correlation", order: "cluster",
    vectors: Array.from({ length: 72 }, () => Array.from({ length: 32 }, random)) }]],
  ["dynamics", "35 x 35 basin", [{ view: "basins", model: "unforced-duffing", grid: 35, steps: 320 }]],
  ["sets", "UpSet query + deviation", [{
    sets: Array.from({ length: 6 }, (_, i) => ({
      id: `S${i + 1}`,
      members: Array.from({ length: 120 }, (_, m) => m).filter(m => ((m + i * 7) % (i + 2)) === 0),
    })),
    sort: "deviation",
    query: { must: ["S1", "S2"], not: ["S6"] },
  }]],
  ["plot", "series SBD alignment (24 x 64)", [{
    view: "series",
    align: "sbd",
    series: Array.from({ length: 24 }, (_, i) => ({
      id: `s-${i}`,
      group: i < 12 ? "Pulse" : "Step",
      values: Array.from({ length: 64 }, (_, t) => Math.sin((t - (i % 6)) * 0.22) + (i >= 12 ? Math.cos(t * 0.11) : 0)),
    })),
  }]],
  ["matrix", "36 x 64 SBD distance cluster", [{
    kind: "distance",
    metric: "sbd",
    order: "cluster",
    vectors: Array.from({ length: 36 }, (_, i) =>
      Array.from({ length: 64 }, (_, t) => Math.sin((t - (i % 7)) * 0.2) + 0.1 * random())),
  }]],
  ["decision", "RRT* 250-step search", [{
    search: {
      algorithm: "rrt*",
      bounds: [[0, 100], [0, 64]],
      start: [10, 32],
      goal: { center: [90, 32], radius: 6 },
      obstacles: [{ id: "wall", kind: "box", min: [42, 14], max: [54, 50] }],
      iterations: 250,
      seed: 7,
    },
  }]],
  ["decision", "3-state belief simplex", [{
    simplex: {
      states: ["Channel", "Shoal", "Reef"],
      trajectory: [[0.45, 0.3, 0.25], [0.72, 0.18, 0.1], [0.2, 0.3, 0.5]],
      bounds: {
        alphas: [
          { id: "a0", action: "Sonar", values: [9, 6, 4] },
          { id: "a1", action: "Pass", values: [12, 2, -4] },
          { id: "a2", action: "Detour", values: [6, 7, 8] },
        ],
        corners: [13, 8, 9],
        resolution: 18,
      },
    },
  }]],
);

async function measure(engine, workload, configs) {
  if (!Viz.engines.includes(engine)) throw new Error(`Unknown engine: ${engine}`);
  const { layout } = (await import(`../engine/viz-${engine}.js`)).default;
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

for (const args of cases) console.log(JSON.stringify(await measure(...args)));

{
  const multivariate = (await import("../engine/viz-multivariate.js")).default;
  const rows = Array.from({ length: 500 }, (_, i) => ({
    id: `r${i}`,
    values: {
      age: i % 3 === 0 ? "young" : "senior",
      role: (i * 5) % 3 === 0 ? "ops" : "eng",
      access: (i * 7) % 4 === 0 ? "root" : "read",
      alert: (i * 11) % 5 === 0 ? "high" : "low",
    },
  }));
  const dag = [
    { attribute: "age", parents: [] },
    { attribute: "role", parents: ["age"] },
    { attribute: "access", parents: ["role"] },
    { attribute: "alert", parents: ["age", "access"] },
  ];
  const run = () => multivariate.compareStages({ rows }, dag, { epsilon: 0.8, count: 500, seed: 42 });
  const sample = run();
  const geometryBytes = Buffer.byteLength(JSON.stringify(sample));
  const timings = Array.from({ length: 7 }, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  global.gc();
  const before = process.memoryUsage().heapUsed;
  const retained = Array.from({ length: 12 }, run);
  global.gc();
  const heapDeltaBytes = Math.round((process.memoryUsage().heapUsed - before) / retained.length);
  console.log(JSON.stringify({
    engine: "multivariate",
    workload: "PrivBayes compareStages (500 rows)",
    medianMs: +timings[3].toFixed(3),
    marks: sample.queries.length,
    geometryBytes,
    heapDeltaBytes,
  }));
}
