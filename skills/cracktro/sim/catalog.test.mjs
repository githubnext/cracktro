import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import { renderCatalog } from "./catalog.mjs";

test("statistical reference matches public catalog; regenerate with node sim/catalog.mjs", () => {
  assert.equal(readFileSync(new URL("catalog.md", import.meta.url), "utf8").replaceAll("\r\n", "\n"), renderCatalog());
});

for (const id of ["population", "monteCarlo", "inference", "bayes", "regression", "causal"]) {
  test(`${id}: catalog example produces a report`, async t => {
    const { example, next } = CracktroSim.statistics.catalog[id];
    for (const name of next) assert.ok(Object.hasOwn(CracktroSim.statistics.catalog, name));
    const spec = CracktroSim[id](example);
    const worker = nodeWorker(new URL(`../engine/${spec.model}`, import.meta.url));
    const sim = CracktroSim.create({ ...spec, worker, seed: 42 });
    t.after(() => sim.close());
    await sim.ready;
    await sim.step();
    assert.equal((await stateAt(sim, 1)).report.engine, id);
  });
}
