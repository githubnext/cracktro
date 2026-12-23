#!/usr/bin/env node
// Visual metaphor catalog: recognizable miniature worlds whose rules run on existing Cracktro simulation engines.
// Data lives in families/<family>.json; catalog.md is generated from it. Guide: ../metaphors.md.
//   node metaphors/catalog.mjs                       regenerate catalog.md
//   node metaphors/catalog.mjs search [terms...] [--family F] [--mechanism M] [--engine E] [--signal S] [--json]
//   node metaphors/catalog.mjs show <id>             one entry as JSON
//   node metaphors/catalog.mjs check-pass FILE|-     validate a band metaphor pass
// Run a recipe's baseline and intervention with run.mjs. Pure module: no workers start here.
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { isMain } from "../is-main.mjs";

export const FAMILIES = [
  { id: "flow", title: "Flow and throughput", question: "Where does work pile up, and what limits the rate that leaves?" },
  { id: "queuing", title: "Queuing and contention", question: "Why does waiting explode before capacity runs out?" },
  { id: "scheduling", title: "Scheduling and synchronization", question: "Which order, handoff or join sets the finish time?" },
  { id: "allocation", title: "Resource allocation", question: "Who gets a scarce resource, and what does the split cost later?" },
  { id: "feedback", title: "Feedback and delays", question: "Why does a correction overshoot, oscillate or settle?" },
  { id: "competition", title: "Competition and cooperation", question: "When do individual choices drain or sustain a shared good?" },
  { id: "emergence", title: "Emergent behavior", question: "How do local rules produce a pattern no individual intends?" },
  { id: "optimization", title: "Optimization and search", question: "How do we find a good setting, and when does tuning stop paying?" },
  { id: "uncertainty", title: "Probability and uncertainty", question: "What does a single outcome say about the distribution behind it?" },
  { id: "failure", title: "Failure propagation and recovery", question: "How does one failure spread, and what absorbs it?" },
  { id: "adaptation", title: "Adaptation and learning", question: "How does evidence or practice change a system over time?" },
  { id: "governance", title: "Trust and governance", question: "How do rules, checks and confidence decide what a group trusts?" },
  { id: "information", title: "Information transmission", question: "How does a message spread, degrade or get confirmed?" },
  { id: "conservation", title: "Conservation and accumulation", question: "What is conserved, and how does a stock integrate its flows?" },
];

// Recipes must use a `factory` engine: a declarative CracktroSim config, no new worker. `copy` workers are alternatives.
const ENG = "../simulator-engineering.md";
export const ENGINES = {
  pipeline: { kind: "factory", factory: "CracktroSim.pipeline", model: "engine/pipeline.js", guide: `${ENG}#discrete-event-pipelines` },
  agents: { kind: "factory", factory: "CracktroSim.agents", model: "engine/agents.js", guide: `${ENG}#agent-populations` },
  dynamics: { kind: "factory", factory: "CracktroSim.dynamics", model: "engine/dynamics.js", guide: `${ENG}#stock-and-flow-dynamics` },
  monteCarlo: { kind: "factory", factory: "CracktroSim.monteCarlo", model: "engine/monte-carlo.js", guide: `${ENG}#monte-carlo-experiments` },
  pde1d: { kind: "factory", factory: "CracktroSim.pde1d", model: "engine/pde1d.js", guide: "../simulator-pde.md#declarative-1d-pdes" },
  population: { kind: "factory", factory: "CracktroSim.population", model: "engine/population.js", guide: "../sim/population.md" },
  inference: { kind: "factory", factory: "CracktroSim.inference", model: "engine/inference.js", guide: "../sim/inference.md" },
  bayes: { kind: "factory", factory: "CracktroSim.bayes", model: "engine/bayes.js", guide: "../sim/bayes.md" },
  regression: { kind: "factory", factory: "CracktroSim.regression", model: "engine/regression.js", guide: "../sim/regression.md" },
  causal: { kind: "factory", factory: "CracktroSim.causal", model: "engine/causal.js", guide: "../sim/causal.md" },
  "work-queue": { kind: "copy", model: "sim/work-queue.js", guide: "../simulator-catalog.md#model-catalog" },
  handshake: { kind: "copy", model: "sim/handshake.js", guide: "../simulator-catalog.md#model-catalog" },
  capacity: { kind: "copy", model: "sim/capacity.js", guide: "../simulator-slides.md#slider-first-experiment" },
  physics2d: { kind: "copy", model: "engine/physics2d.js", guide: "../simulator-physics.md#2d-physics" },
};

// Controlled vocabulary for what the audience reads off the screen.
export const SIGNALS = ["queue", "throughput", "latency", "utilization", "backlog", "stock", "rate", "oscillation", "peak",
  "spread", "share", "tail", "estimate", "uncertainty", "error", "bias", "effect", "resource"];

const LISTS = ["mechanisms", "objectives", "concepts", "entities", "relationships", "state", "rules", "constraints",
  "parameters", "observables", "discoveries", "progression", "assumptions", "breaks", "signals"];
const TEXT = ["id", "name", "family", "environment", "visual"];
const KEYS = new Set([...TEXT, ...LISTS, "recipe", "alternatives"]);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const str = v => typeof v === "string" && v.trim().length > 0;
const slug = s => s.toLowerCase().replace(/[^a-z0-9 -]/g, "").trim().replace(/\s+/g, "-");
const key = k => (/^\d+$/.test(k) ? Number(k) : k);

export function loadCatalog() {
  return FAMILIES.flatMap(f => {
    const data = JSON.parse(readFileSync(new URL(`families/${f.id}.json`, import.meta.url), "utf8"));
    if (data.family !== f.id) throw new Error(`families/${f.id}.json: family must be "${f.id}"`);
    return data.metaphors.map(m => ({ family: f.id, ...m }));
  });
}

// Dot path with numeric array indices: "stages.0.queued".
export function getPath(value, path) {
  return String(path).split(".").reduce((v, k) => (v == null ? undefined : v[key(k)]), value);
}

export function setPath(value, path, next) {
  const keys = String(path).split(".");
  const last = keys.pop();
  const parent = keys.reduce((v, k) => v?.[key(k)], value);
  if (parent == null || typeof parent !== "object") throw new Error(`cannot set ${path}`);
  parent[key(last)] = next;
  return value;
}

/** Structural check of every entry; returns error strings. Recipes are executed by catalog.test.mjs, not here. */
export function validateCatalog(catalog = loadCatalog()) {
  const errors = [];
  const ids = new Set();
  const families = new Set(FAMILIES.map(f => f.id));
  for (const m of catalog) {
    const at = `metaphor ${m?.id ?? "?"}`;
    for (const k of Object.keys(m)) if (!KEYS.has(k)) errors.push(`${at}: unknown key ${k}`);
    for (const k of TEXT) if (!str(m[k])) errors.push(`${at}: ${k} is required`);
    for (const k of LISTS)
      if (!Array.isArray(m[k]) || !m[k].length || !m[k].every(str)) errors.push(`${at}: ${k} needs at least one entry`);
    if (!SLUG.test(m.id ?? "") || slug(m.name ?? "") !== m.id) errors.push(`${at}: id must be the kebab-case name`);
    if (ids.has(m.id)) errors.push(`${at}: duplicate id`);
    ids.add(m.id);
    if (!families.has(m.family)) errors.push(`${at}: unknown family ${m.family}`);
    for (const s of m.signals ?? []) if (!SIGNALS.includes(s)) errors.push(`${at}: unknown signal ${s}`);
    if ((m.progression?.length ?? 0) < 2) errors.push(`${at}: progression needs at least two reveals for reuse across slides`);
    const r = m.recipe;
    if (!r || typeof r !== "object") { errors.push(`${at}: recipe is required`); continue; }
    if (ENGINES[r.engine]?.kind !== "factory")
      errors.push(`${at}: recipe engine must be one of ${Object.keys(ENGINES).filter(e => ENGINES[e].kind === "factory").join(", ")}`);
    if (!r.config || typeof r.config !== "object") errors.push(`${at}: recipe.config is required`);
    if (!Number.isSafeInteger(r.steps) || r.steps < 1 || r.steps > 2000) errors.push(`${at}: recipe.steps must be 1–2000`);
    for (const k of ["prediction", "question"]) if (!str(r[k])) errors.push(`${at}: recipe.${k} is required`);
    const iv = r.intervention;
    if (!iv || !str(iv.label) || !iv.set || typeof iv.set !== "object" || !Object.keys(iv.set).length)
      errors.push(`${at}: recipe.intervention needs a label and at least one set path`);
    else for (const path of Object.keys(iv.set)) {
      try { setPath(structuredClone(r.config ?? {}), path, iv.set[path]); }
      catch { errors.push(`${at}: intervention path ${path} is not in the config`); }
    }
    if (!r.observe || typeof r.observe !== "object" || !Object.keys(r.observe).length || !Object.values(r.observe).every(str))
      errors.push(`${at}: recipe.observe maps labels to state paths`);
    for (const a of m.alternatives ?? []) {
      if (!ENGINES[a?.engine]) errors.push(`${at}: unknown alternative engine ${a?.engine}`);
      if (!str(a?.use)) errors.push(`${at}: alternative ${a?.engine} needs a use`);
    }
  }
  for (const f of FAMILIES)
    if (catalog.filter(m => m.family === f.id).length < 2) errors.push(`family ${f.id}: needs at least two metaphors`);
  return errors;
}

const words = s => String(s).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1);
const stem = w => w.replace(/(ing|ed|es|s)$/, "");
const WEIGHTS = { name: 4, mechanisms: 4, objectives: 3, concepts: 3, signals: 3, observables: 2, family: 2, engine: 2, environment: 1, discoveries: 1 };

/** Ranks entries by query terms over mechanisms, objectives, concepts, observables and engines; filters are exact. */
export function search(catalog, { terms = [], family, mechanism, engine, signal } = {}) {
  const query = [...new Set(terms.flatMap(words).map(stem))];
  return catalog
    .filter(m => !family || m.family === family)
    .filter(m => !mechanism || m.mechanisms.some(x => stem(x) === stem(mechanism)))
    .filter(m => !engine || m.recipe.engine === engine || m.alternatives?.some(a => a.engine === engine))
    .filter(m => !signal || m.signals.includes(signal))
    .map(m => {
      const fields = { ...m, family: [m.family, FAMILIES.find(f => f.id === m.family).title],
        engine: [m.recipe.engine, ...(m.alternatives ?? []).map(a => a.engine)] };
      let score = 0;
      const matched = new Set();
      for (const [field, weight] of Object.entries(WEIGHTS)) {
        const bag = new Set([fields[field]].flat().flatMap(words).map(stem));
        for (const q of query) if (bag.has(q)) { score += weight; matched.add(field); }
      }
      return { id: m.id, name: m.name, family: m.family, engine: m.recipe.engine, score, matched: [...matched] };
    })
    .filter(r => !query.length || r.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export const CRITERIA = ["fidelity", "clarity", "familiarity", "feasibility"];
const sum = c => CRITERIA.reduce((s, k) => s + (c?.scores?.[k] ?? 0), 0);

/**
 * Validates a band metaphor pass (private JSON kept with the story inventory, never served):
 * {version:1, deck, revision, bands:[{id, substantive, processes, mechanism, candidates, selected, ...}]}.
 * A substantive band either selects an engine with prediction, intervention, observable and slides,
 * optionally with more mechanisms in `additional[]`, or records `still: {reason, loss}`.
 */
export function validatePass(pass, catalog = loadCatalog()) {
  const errors = [];
  const byId = new Map(catalog.map(m => [m.id, m]));
  if (!pass || typeof pass !== "object" || pass.version !== 1) return ["metaphor pass needs version 1"];
  for (const k of ["deck", "revision"]) if (!str(pass[k])) errors.push(`metaphor pass: ${k} is required`);
  if (!Array.isArray(pass.bands) || !pass.bands.length) return [...errors, "metaphor pass: bands[] is required"];
  const seen = new Set();
  for (const [i, b] of pass.bands.entries()) {
    if (!str(b?.id)) { errors.push(`bands[${i}]: id is required`); continue; }
    const at = `band ${b.id}`;
    if (seen.has(b.id)) errors.push(`${at}: duplicate band`);
    seen.add(b.id);
    if (typeof b.substantive !== "boolean") errors.push(`${at}: substantive must be boolean`);
    if (b.additional !== undefined && !Array.isArray(b.additional)) errors.push(`${at}: additional must be an array`);
    const additional = Array.isArray(b.additional) ? b.additional : [];
    if (!b.substantive && b.still !== undefined) {
      errors.push(`${at}: still applies only to substantive bands`);
      continue;
    }
    if (!b.substantive && b.selected === undefined && !additional.length) continue;
    if (!Array.isArray(b.processes) || !b.processes.length || !b.processes.every(str))
      errors.push(`${at}: list the abstract processes and hidden dynamics in processes[]`);
    if (b.still !== undefined && additional.length) errors.push(`${at}: still bands cannot plan additional simulations`);
    validateMechanism(b, at, b.still !== undefined);
    const worlds = new Set([b.selected]);
    for (const [j, entry] of additional.entries()) {
      const next = `${at} additional[${j}]`;
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        errors.push(`${next}: expected a simulation plan`);
        continue;
      }
      if (entry.still !== undefined) errors.push(`${next}: still applies to the whole band`);
      validateMechanism(entry, next, false);
      if (str(entry.selected) && worlds.has(entry.selected)) errors.push(`${next}: reuse a selected world in its slides[]`);
      worlds.add(entry.selected);
    }
  }
  return errors;

  function validateMechanism(plan, at, still) {
    if (!str(plan.mechanism)) errors.push(`${at}: name the mechanism the audience needs to understand`);
    const candidates = Array.isArray(plan.candidates) ? plan.candidates : [];
    if (candidates.length < 3) errors.push(`${at}: compare at least three candidate metaphors`);
    const names = new Set();
    for (const c of candidates) {
      const id = c?.metaphor;
      if (!str(id) || (!byId.has(id) && !/^custom:[a-z0-9-]+$/.test(id)))
        errors.push(`${at}: candidate ${id ?? "?"} must be a catalog id or custom:<kebab-name>`);
      if (names.has(id)) errors.push(`${at}: duplicate candidate ${id}`);
      names.add(id);
      for (const k of CRITERIA)
        if (!Number.isInteger(c?.scores?.[k]) || c.scores[k] < 0 || c.scores[k] > 3) errors.push(`${at}: candidate ${id} needs ${k} scored 0–3`);
      if (!str(c?.breaks)) errors.push(`${at}: candidate ${id} needs breaks (where the analogy fails)`);
    }
    if (still) {
      if (!str(plan.still?.reason) || !str(plan.still?.loss)) errors.push(`${at}: still needs a reason and the prediction or agency lost (loss)`);
      return;
    }
    const pick = candidates.find(c => c && c.metaphor === plan.selected);
    if (!pick) { errors.push(`${at}: selected must name one of its candidates, or record still`); return; }
    if (!(pick.scores?.fidelity >= 2)) errors.push(`${at}: selected metaphor needs structural fidelity of at least 2`);
    if (!(pick.scores?.feasibility >= 2)) errors.push(`${at}: selected metaphor needs simulation feasibility of at least 2`);
    if (sum(pick) < Math.max(...candidates.map(sum)) && !str(plan.why)) errors.push(`${at}: selected metaphor scores below another candidate; explain in why`);
    const m = byId.get(plan.selected);
    if (!Object.hasOwn(ENGINES, plan.engine)) errors.push(`${at}: engine must be one of ${Object.keys(ENGINES).join(", ")}`);
    else if (m && m.recipe.engine !== plan.engine && !m.alternatives?.some(a => a.engine === plan.engine) && !str(plan.why))
      errors.push(`${at}: ${plan.engine} is not mapped for ${plan.selected}; explain in why`);
    for (const k of ["prediction", "intervention", "observable"]) if (!str(plan[k])) errors.push(`${at}: ${k} is required`);
    if (!Array.isArray(plan.slides) || !plan.slides.length || !plan.slides.every(str)) errors.push(`${at}: slides[] names where the metaphor runs`);
  }
}

const list = xs => xs.join("; ");
const link = id => `[${id}](#${id})`;
const engineLink = e => `[\`${e}\`](${ENGINES[e].guide})`;

function renderEntry(m) {
  const r = m.recipe;
  const alt = (m.alternatives ?? []).map(a => `${engineLink(a.engine)}: ${a.use}`);
  return `### ${m.name}

${FAMILIES.find(f => f.id === m.family).title} · mechanisms: ${m.mechanisms.join(", ")} · engine: ${engineLink(r.engine)} · signals: ${m.signals.join(", ")}

${m.environment}

- **Explains:** ${list(m.concepts)}
- **Teaching objectives:** ${list(m.objectives)}
- **Entities:** ${list(m.entities)}
- **Relationships:** ${list(m.relationships)}
- **State:** ${list(m.state)}
- **Rules:** ${list(m.rules)}
- **Constraints:** ${list(m.constraints)}
- **Levers:** ${list(m.parameters)}
- **Observables:** ${list(m.observables)}
- **Discoveries:** ${list(m.discoveries)}
- **Visual:** ${m.visual}
- **Progressive reveal:** ${m.progression.map((p, i) => `(${i + 1}) ${p}`).join(" ")}
- **Assumptions:** ${list(m.assumptions)}
- **Where it breaks:** ${list(m.breaks)}${alt.length ? `\n- **Alternatives:** ${list(alt)}` : ""}

**Recipe.** ${r.question} Predict: ${r.prediction} Intervention: ${r.intervention.label}
\`node metaphors/run.mjs ${m.id}\` compares both runs after ${r.steps} steps.

\`\`\`json
${JSON.stringify({ engine: r.engine, config: r.config, steps: r.steps, set: r.intervention.set, observe: r.observe })}
\`\`\``;
}

function index(catalog, keysOf) {
  const map = new Map();
  for (const m of catalog) for (const k of keysOf(m)) map.set(k, [...(map.get(k) ?? []), m.id]);
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, ids]) => `| ${k} | ${ids.map(link).join(", ")} |`).join("\n");
}

export function renderCatalog(catalog = loadCatalog()) {
  const families = FAMILIES.map(f => {
    const ms = catalog.filter(m => m.family === f.id);
    return `## ${f.title}

${f.question}

| Metaphor | Engine | Teaches |
|---|---|---|
${ms.map(m => `| ${link(m.id)} | \`${m.recipe.engine}\` | ${m.objectives[0]} |`).join("\n")}

${ms.map(renderEntry).join("\n\n")}`;
  });
  const engines = Object.keys(ENGINES).filter(e => catalog.some(m => m.recipe.engine === e || m.alternatives?.some(a => a.engine === e)));
  const used = (e, pick) => catalog.filter(pick).map(m => link(m.id)).join(", ") || "—";
  return `---
keywords: metaphor catalog, mechanisms, observable, teaching objectives, engine, families
---

# Visual metaphor catalog

Generated from \`metaphors/families/*.json\`; regenerate from the skill directory with
\`node metaphors/catalog.mjs\`. ${catalog.length} metaphors in ${FAMILIES.length} mechanism families.
Use it during the [metaphor pass](../metaphors.md#metaphor-pass). Search instead of reading the whole file:

\`\`\`sh
node metaphors/catalog.mjs search bottleneck --signal queue
node metaphors/catalog.mjs search --engine dynamics --family feedback
node metaphors/catalog.mjs show canal-locks
node metaphors/run.mjs canal-locks
\`\`\`

Every recipe is a declarative config for an existing engine. \`run.mjs\` runs the baseline and the
intervention with seed 42 and prints the observables, so check the prediction before building a slide.
Numbers are illustrative model output, never measurements.

## Index by mechanism

| Mechanism | Metaphors |
|---|---|
${index(catalog, m => m.mechanisms)}

## Index by observable

| Signal | Metaphors |
|---|---|
${index(catalog, m => m.signals)}

## Index by engine

| Engine | Recipe | Alternative |
|---|---|---|
${engines.map(e => `| ${engineLink(e)} | ${used(e, m => m.recipe.engine === e)} | ${used(e, m => m.alternatives?.some(a => a.engine === e))} |`).join("\n")}

## Index by teaching objective

| Metaphor | Objectives |
|---|---|
${catalog.map(m => `| ${link(m.id)} | ${list(m.objectives)} |`).join("\n")}

${families.join("\n\n")}
`;
}

export function main(argv = process.argv.slice(2), log = console.log) {
  const [cmd, ...rest] = argv;
  const catalog = loadCatalog();
  if (!cmd || cmd === "render") {
    const errors = validateCatalog(catalog);
    if (errors.length) { errors.forEach(e => log(`error: ${e}`)); return 1; }
    writeFileSync(new URL("catalog.md", import.meta.url), renderCatalog(catalog));
    log(`wrote metaphors/catalog.md (${catalog.length} metaphors)`);
    return 0;
  }
  if (cmd === "search") {
    const { values: o, positionals } = parseArgs({ args: rest, allowPositionals: true, options: {
      family: { type: "string" }, mechanism: { type: "string" }, engine: { type: "string" }, signal: { type: "string" }, json: { type: "boolean" },
    } });
    const { json, ...filters } = o;
    const hits = search(catalog, { terms: positionals, ...filters });
    if (json) log(JSON.stringify(hits, null, 2));
    else for (const h of hits) log(`${h.id}\t${h.family}\t${h.engine}\t${h.score}${h.matched.length ? `\t${h.matched.join(",")}` : ""}`);
    return hits.length ? 0 : 1;
  }
  if (cmd === "show") {
    const m = catalog.find(x => x.id === rest[0]);
    if (!m) { log(`unknown metaphor ${rest[0] ?? ""}`); return 1; }
    log(JSON.stringify(m, null, 2));
    return 0;
  }
  if (cmd === "check-pass") {
    if (rest.length !== 1) throw new Error("check-pass needs FILE or -");
    let pass;
    try { pass = JSON.parse(readFileSync(rest[0] === "-" ? 0 : rest[0], "utf8")); }
    catch (e) { if (e instanceof SyntaxError) { log("invalid metaphor pass: malformed JSON"); return 1; } throw e; }
    const errors = validatePass(pass, catalog);
    if (errors.length) { errors.forEach(e => log(`error: ${e}`)); return 1; }
    log(`metaphor pass ok: ${pass.bands.filter(b => b.substantive).length} substantive bands`);
    return 0;
  }
  log("usage: catalog.mjs [render] | search [terms...] [--family F] [--mechanism M] [--engine E] [--signal S] [--json] | show <id> | check-pass FILE|-");
  return 2;
}

if (isMain(import.meta.url)) process.exitCode = main();
