import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

test("10,000 individuals and one million trials keep bounded worker state", { timeout: 30000 }, async t => {
  async function measure(spec, steps) {
    const worker = nodeWorker(new URL(`../engine/${spec.model}`, import.meta.url))();
    const sim = CracktroSim.create({ ...spec, worker: () => worker, seed: 42 });
    t.after(() => sim.close());
    await sim.ready;
    await sim.step(steps, { timeout: 10000 });
    const state = await stateAt(sim, steps);
    const { used_heap_size, external_memory } = await worker.thread.getHeapStatistics();
    assert.ok(used_heap_size + external_memory < 64 * 1024 * 1024, `${spec.model} exceeds 64 MiB`);
    await sim.close();
    return state;
  }
  const source = await measure(CracktroSim.population({
    population: { size: 10000 }, outcome: "time", count: 10000,
    attributes: [{ name: "time", distribution: { kind: "uniform", min: 0, max: 1 } }],
  }), 1);
  assert.equal(new Set(source.sample.indices).size, 10000);
  const state = await measure(CracktroSim.monteCarlo({
    batch: 100000, histogram: { min: 0, max: 1, bins: 128 },
    experiments: [{ name: "time", inputs: [{ kind: "uniform", min: 0, max: 1 }] }],
  }), 10);
  assert.equal(state.samples, 1000000);
  assert.equal(state.results[0].histogram.reduce((sum, count) => sum + count), state.samples);
  assert.ok(Buffer.byteLength(JSON.stringify(state)) < 4096);
});
