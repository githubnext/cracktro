import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FAMILIES, loadCatalog, renderCatalog, search, validateCatalog, validatePass } from "./catalog.mjs";
import { main as run, runRecipe } from "./run.mjs";

const catalog = loadCatalog();

test("metaphor catalog is valid, covers every mechanism family and matches catalog.md; regenerate with node metaphors/catalog.mjs", () => {
  assert.deepEqual(validateCatalog(catalog), []);
  assert.ok(catalog.length >= 40, `${catalog.length} metaphors`);
  for (const f of FAMILIES) assert.ok(catalog.filter(m => m.family === f.id).length >= 2, f.id);
  assert.equal(readFileSync(new URL("catalog.md", import.meta.url), "utf8").replaceAll("\r\n", "\n"), renderCatalog(catalog));
  const guide = readFileSync(new URL("../metaphors.md", import.meta.url), "utf8");
  assert.match(guide, /\]\(metaphors\/catalog\.md\)/);
});

test("validateCatalog rejects broken recipes", () => {
  const [first] = catalog;
  const broken = structuredClone(first);
  broken.recipe.intervention.set = { "no.such.path": 1 };
  broken.recipe.engine = "nope";
  const errors = validateCatalog([broken, ...catalog.slice(1)]);
  assert.ok(errors.some(e => /engine/.test(e)), errors.join("\n"));
});

test("search filters by mechanism, signal, engine and family and ranks term matches", () => {
  const ids = q => search(catalog, q).map(r => r.id);
  assert.ok(ids({ terms: ["bottleneck"] }).includes("canal-locks"));
  assert.ok(ids({ signal: "queue", engine: "pipeline" }).every(id => catalog.find(m => m.id === id).signals.includes("queue")));
  assert.ok(ids({ family: "feedback" }).every(id => catalog.find(m => m.id === id).family === "feedback"));
  assert.deepEqual(ids({ terms: ["zzzunmatched"] }), []);
});

test("recipe help shows usage without requiring a metaphor ID", async () => {
  const output = [];
  assert.equal(await run(["--help"], line => output.push(line)), 0);
  assert.match(output.join("\n"), /usage:.*<metaphor-id>.*--seed.*--json/);
});

test("every recipe runs and its intervention changes an observable", { timeout: 120_000 }, async () => {
  for (const m of catalog) {
    const r = await runRecipe(m);
    const labels = Object.keys(m.recipe.observe);
    for (const l of labels) {
      assert.ok(Number.isFinite(r.baseline[l]), `${m.id} baseline ${l}`);
      assert.ok(Number.isFinite(r.after[l]), `${m.id} after ${l}`);
    }
    assert.ok(labels.some(l => Math.abs(r.baseline[l] - r.after[l]) > 1e-9), `${m.id}: intervention changed nothing`);
  }
});

test("validatePass enforces the band metaphor pass", () => {
  const candidates = [
    { metaphor: "supermarket-checkouts", scores: { fidelity: 3, clarity: 3, familiarity: 3, feasibility: 3 }, breaks: "Shoppers choose lines." },
    { metaphor: "canal-locks", scores: { fidelity: 2, clarity: 2, familiarity: 2, feasibility: 3 }, breaks: "Locks batch boats." },
    { metaphor: "custom:airport-security", scores: { fidelity: 2, clarity: 3, familiarity: 3, feasibility: 1 }, breaks: "Not in the catalog." },
  ];
  const band = { id: "queues", substantive: true, processes: ["requests wait for workers"], mechanism: "utilization near 1 explodes waiting",
    candidates, selected: "supermarket-checkouts", engine: "pipeline", prediction: "Opening one more lane halves the wait.",
    intervention: "Lanes 2 → 3", observable: "Mean wait", slides: ["checkout"] };
  const pass = { version: 1, deck: "talk", revision: "abc", bands: [band, { id: "outro", substantive: false }] };
  assert.deepEqual(validatePass(pass), []);
  const bad = (patch, re) => assert.ok(validatePass({ ...pass, bands: [{ ...band, ...patch }] }).some(e => re.test(e)), String(re));
  bad({ candidates: candidates.slice(0, 2) }, /three candidate/);
  bad({ selected: "canal-locks" }, /explain in why/);
  bad({ selected: "custom:airport-security", why: "Audience flies a lot." }, /feasibility/);
  bad({ engine: "regression" }, /not mapped/);
  bad({ prediction: "" }, /prediction/);
  bad({ candidates: [...candidates.slice(0, 2), { ...candidates[2], metaphor: "Airport" }] }, /catalog id or custom/);
  bad({ selected: undefined, still: { reason: "A proof" } }, /loss/);
  bad({ substantive: false, still: { reason: "Skip it" } }, /only to substantive/);
  assert.deepEqual(validatePass({ ...pass, bands: [{ ...band, selected: undefined, still: { reason: "A proof", loss: "No prediction" } }] }), []);

  const second = { mechanism: "Batching changes throughput", candidates, selected: "canal-locks", engine: "pipeline",
    why: "The second experiment needs batching.", prediction: "More boats finish per step.", intervention: "Double the batch",
    observable: "Boats completed", slides: ["locks"] };
  assert.deepEqual(validatePass({ ...pass, bands: [{ ...band, additional: [second] }] }), []);
  assert.deepEqual(validatePass({ ...pass, bands: [{ ...band, substantive: false }] }), []);
  bad({ additional: [{ ...second, prediction: "" }] }, /additional\[0\]: prediction/);
  bad({ additional: [{ ...second, selected: band.selected }] }, /reuse a selected world/);
  bad({ additional: [second], still: { reason: "A proof", loss: "No prediction" } }, /still bands cannot/);
});
