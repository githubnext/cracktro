#!/usr/bin/env node
// Runs a metaphor recipe on its existing engine twice (baseline, then with the intervention's `set` paths) with the
// same seed and prints the observables side by side. Node only: the deck attaches the same config with CracktroSim.attach.
//   node metaphors/run.mjs <id> [--seed 42] [--json]
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";
import { ENGINES, getPath, loadCatalog, setPath } from "./catalog.mjs";

async function observe(engine, config, steps, paths, seed) {
  const spec = CracktroSim[engine](config);
  const sim = CracktroSim.create({ ...spec, worker: nodeWorker(new URL(`../${ENGINES[engine].model}`, import.meta.url)), seed });
  try {
    await sim.ready;
    const at = stateAt(sim, steps);
    await sim.step(steps);
    const state = await at;
    return Object.fromEntries(Object.entries(paths).map(([label, path]) => [label, getPath(state, path)]));
  } finally {
    await sim.close();
  }
}

/** Baseline and intervention observables after `recipe.steps` steps with one seed. */
export async function runRecipe(metaphor, { seed = 42 } = {}) {
  const { engine, config, steps, intervention, observe: paths } = metaphor.recipe;
  const changed = structuredClone(config);
  for (const [path, value] of Object.entries(intervention.set)) setPath(changed, path, value);
  const baseline = await observe(engine, config, steps, paths, seed);
  const after = await observe(engine, changed, steps, paths, seed);
  return { id: metaphor.id, engine, steps, seed, intervention: intervention.label, baseline, after };
}

const fmt = v => (typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(3)) : JSON.stringify(v));
const usage = "usage: run.mjs <metaphor-id> [--seed N] [--json]";

export async function main(argv = process.argv.slice(2), log = console.log) {
  const { values: o, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { seed: { type: "string", default: "42" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" } } });
  if (o.help) { log(usage); return 0; }
  const m = loadCatalog().find(x => x.id === positionals[0]);
  if (!m) { log(`${usage}${positionals[0] ? `; unknown ${positionals[0]}` : ""}`); return 1; }
  const result = await runRecipe(m, { seed: Number(o.seed) });
  if (o.json) { log(JSON.stringify(result, null, 2)); return 0; }
  log(`${m.name} · ${m.recipe.engine} · ${result.steps} steps · seed ${result.seed}`);
  log(`Question: ${m.recipe.question}`);
  log(`Predict: ${m.recipe.prediction}`);
  log(`Intervention: ${result.intervention}`);
  for (const label of Object.keys(result.baseline)) log(`  ${label}: ${fmt(result.baseline[label])} → ${fmt(result.after[label])}`);
  return 0;
}

if (isMain(import.meta.url)) process.exitCode = await main();
