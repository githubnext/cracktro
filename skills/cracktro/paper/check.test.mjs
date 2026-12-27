import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkPaperPhases } from "./check.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const digest = "a".repeat(64);

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "cracktro-paper-phases-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "source.json");
  const workDir = join(root, "work");
  writeFileSync(source, JSON.stringify({ documents: [{ format: "pdf", sha256: digest }] }));
  mkdirSync(join(workDir, "research"), { recursive: true });
  return { root, source, workDir };
}

function writeReadyPhases(workDir) {
  const pinned = { sourceDigest: digest };
  for (const role of ["paper", "repository", "data", "literature", "assessment"]) {
    writeFileSync(join(workDir, "research", `${role}.json`),
      JSON.stringify({ ...pinned, summary: `${role} review` }));
  }
  writeFileSync(join(workDir, "dossier.json"), JSON.stringify({
    ...pinned,
    questions: [{ id: "q", question: "What changes?" }],
    claims: [{ id: "c", question: "q", statement: "The value changes", warrant: "Weights change",
      assumptions: "Two keys", competitors: "Other values", counterexamples: "Equal scores",
      uncertainty: "Rounding", negative: "No change at equality", scope: "One query",
      implications: "Compare outputs", open: "Training effect?", kind: "synthetic",
      support: ["e"], challenge: [] }],
    evidence: [{ id: "e", reference: "paper", version: "v1", locator: "Figure 1",
      result: "Value changes", limit: "Synthetic", kind: "synthetic" }],
  }));
  writeFileSync(join(workDir, "figure-inventory.json"), JSON.stringify({
    ...pinned, figures: [{ id: "fig-1", panels: [{ id: "a", evidence: ["e"], takeaway: "The values diverge" }] }],
  }));
  writeFileSync(join(workDir, "story-selection.json"), JSON.stringify({
    ...pinned,
    candidates: [{ id: "mechanism" }, { id: "counterexample" }, { id: "consequence" }],
    judge: { criteria: ["fidelity", "coherence"], reasons: ["Mechanism clarifies the claim"],
      rejectedAlternatives: [{ candidate: "counterexample", reason: "Less coherent" },
        { candidate: "consequence", reason: "Less memorable" }] },
    selected: "mechanism",
  }));
  writeFileSync(join(workDir, "figure-plan.json"), JSON.stringify({
    ...pinned, mappings: [{ figureId: "fig-1", panelId: "a", slideIds: ["slide-a"], objective: "Compare both values" }],
  }));
}

test("the pre-production gate names missing phases and blocks an empty standalone run", t => {
  const { root, source, workDir } = fixture(t);
  const errors = checkPaperPhases({ sourceFile: source, workDir });
  assert.ok(errors.some(error => error.includes("literature research")));
  assert.ok(errors.some(error => error.includes("scientific dossier")));
  assert.ok(errors.some(error => error.includes("figure inventory")));
  assert.ok(errors.some(error => error.includes("story selection")));
  assert.ok(errors.some(error => error.includes("figure-to-slide plan")));

  const result = spawnSync(process.execPath, [join(here, "check.mjs"), "--source", source, workDir],
    { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /paper phase check: blocked/);
  assert.match(result.stderr, /missing figure inventory artifact/);
});

test("the gate accepts complete pinned phases and requires every figure panel to be planned", t => {
  const { source, workDir } = fixture(t);
  writeReadyPhases(workDir);
  assert.deepEqual(checkPaperPhases({ sourceFile: source, workDir }), []);

  const planPath = join(workDir, "figure-plan.json");
  writeFileSync(planPath, JSON.stringify({ sourceDigest: digest, mappings: [] }));
  assert.ok(checkPaperPhases({ sourceFile: source, workDir })
    .some(error => error.includes("no slide mapping for fig-1/a")));

  writeFileSync(join(workDir, "figure-inventory.json"),
    JSON.stringify({ sourceDigest: digest, figures: [], noFiguresReason: "The reviewed paper has no figures." }));
  assert.deepEqual(checkPaperPhases({ sourceFile: source, workDir }), []);
});

test("synthesis validates only the four science reports, argument and panel links against a trusted pin", t => {
  const { source, workDir } = fixture(t);
  writeReadyPhases(workDir);
  for (const file of ["research/assessment.json", "story-selection.json", "figure-plan.json"]) {
    writeFileSync(join(workDir, file), "not for synthesis");
  }
  const check = (pin = digest, ...args) => spawnSync(process.execPath,
    [join(here, "check.mjs"), "--synthesis-digest", pin, ...args, workDir], { encoding: "utf8" });
  const ready = check();
  assert.equal(ready.status, 0, ready.stderr);
  assert.match(ready.stdout, /paper synthesis check: ready/);
  assert.equal(checkPaperPhases({ sourceFile: source, workDir }).length, 3);
  assert.match(check(digest, "--source", source).stderr, /Usage:/);
  assert.match(check("invalid").stderr, /pinned SHA-256/);

  writeFileSync(join(workDir, "research/data.json"), JSON.stringify({ sourceDigest: "b".repeat(64), summary: "Review" }));
  rmSync(join(workDir, "research/literature.json"));
  const inventory = join(workDir, "figure-inventory.json");
  const report = JSON.parse(readFileSync(inventory, "utf8"));
  report.figures[0].panels[0].evidence = ["unknown"];
  writeFileSync(inventory, JSON.stringify(report));
  const blocked = check();
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /data research: sourceDigest does not match/);
  assert.match(blocked.stderr, /missing literature research/);
  assert.match(blocked.stderr, /fig-1\/a needs dossier evidence IDs/);
  assert.doesNotMatch(blocked.stderr, /assessment|story selection|figure-to-slide plan/);
});

test("malformed figure panels block the CLI without reaching figure-plan validation", t => {
  const { root, source, workDir } = fixture(t);
  writeReadyPhases(workDir);
  const inventoryPath = join(workDir, "figure-inventory.json");
  const planPath = join(workDir, "figure-plan.json");
  writeFileSync(planPath, JSON.stringify({ sourceDigest: digest, mappings: [] }));

  for (const panels of [{}, [null]]) {
    writeFileSync(inventoryPath, JSON.stringify({
      sourceDigest: digest, figures: [{ id: "fig-1", panels }],
    }));

    const errors = checkPaperPhases({ sourceFile: source, workDir });
    assert.ok(errors.some(error => error.startsWith("figure inventory: fig-1")));
    assert.ok(!errors.some(error => error.includes("no slide mapping for fig-1")));

    const result = spawnSync(process.execPath, [join(here, "check.mjs"), "--source", source, workDir],
      { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /paper phase check: blocked/);
    assert.match(result.stderr, /error: figure inventory: fig-1/);
    assert.doesNotMatch(result.stderr, /TypeError|at checkFigurePlan/);
  }
});

test("the gate rejects artifacts from a different paper revision", t => {
  const { source, workDir } = fixture(t);
  writeReadyPhases(workDir);
  const dossierPath = join(workDir, "dossier.json");
  const dossier = JSON.parse(readFileSync(dossierPath, "utf8"));
  dossier.sourceDigest = "b".repeat(64);
  writeFileSync(dossierPath, JSON.stringify(dossier));
  assert.ok(checkPaperPhases({ sourceFile: source, workDir })
    .some(error => error.includes("scientific dossier: sourceDigest does not match")));
});
