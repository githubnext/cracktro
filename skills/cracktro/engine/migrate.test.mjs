import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { introDocuments, starterIntro } from "./migrate.mjs";
import { createRuntime, evaluateAt } from "./worker/runtime.js";
import { validate } from "./validate.mjs";

const source = JSON.parse(readFileSync(starterIntro, "utf8"));
const run = (name, ...args) => spawnSync(process.execPath, [join(import.meta.dirname, `${name}.mjs`), ...args], { encoding: "utf8" });

test("operators never start independent clocks", () => {
  const dir = join(import.meta.dirname, "operators");
  for (const file of readdirSync(dir).filter(name => name.endsWith(".js")))
    assert.doesNotMatch(readFileSync(join(dir, file), "utf8"), /\b(?:Date\.now|performance\.now|setTimeout|setInterval|requestAnimationFrame)\s*\(/, file);
});

test("migration is reproducible, matches the scaffold input and reports unsupported fields", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-migrate-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const graph = join(dir, "graph.json"), tracks = join(dir, "tracks.json");
  for (let i = 0; i < 2; i++) {
    const result = run("migrate", "--out", dir);
    assert.equal(result.status, 0, result.stderr);
    for (const file of ["graph.json", "tracks.json", "migration-report.md"])
      assert.deepEqual(readFileSync(join(dir, file)), readFileSync(new URL(`content/${file}`, starterIntro)));
  }
  const result = run("validate", graph, tracks);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), { errors: [], applied: [] });
  const input = join(dir, "source.json");
  writeFileSync(input, JSON.stringify({ unsupported: true, ...source }, null, 2));
  assert.equal(run("migrate", "--source", input, "--out", dir).status, 1);
  assert.match(readFileSync(join(dir, "migration-report.md"), "utf8"), /- \[ \] .*source.json:2 .*unsupported/);
  writeFileSync(tracks, "{}");
  const bad = run("validate", graph, tracks);
  assert.equal(bad.status, 1);
  assert.ok(JSON.parse(bad.stdout).errors.some(e => e.message.includes("reveal")));
});

test("migration rejects incomplete title text instead of publishing broken controls", () => {
  const input = structuredClone(source);
  delete input.content.copy.ariaLabel;
  assert.throws(() => introDocuments(input), /content\.copy\.ariaLabel/);
  input.content.copy = source.content.copy;
  input.content.cues[2] = null;
  assert.throws(() => introDocuments(input), /content\.cues/);
});

test("title slots use independent presenter starts, including overlaps, rewinds and re-entry", () => {
  const { graph, tracks } = introDocuments(source);
  const runtime = createRuntime();
  assert.equal(runtime.load(graph, tracks), null);
  const at = t => [...runtime.sampleAt(t).values];
  assert.deepEqual(at(0), [0, 0, 0, 0]);
  assert.deepEqual(at(10), [0, 0, 0, 1]);
  runtime.input("steps", [10, 10.1, 12]);
  const mid = at(10.25);
  assert.deepEqual([...evaluateAt(graph, tracks, 10.25, { steps: [10, 10.1, 12] }).values], mid);
  assert.ok(mid[0] > mid[1] && mid[1] > 0 && mid[0] < 1);
  assert.deepEqual(at(11), [1, 1, 0, 1]);
  assert.deepEqual(at(13), [1, 1, 1, 1]);
  assert.deepEqual(at(10.25), mid);
  runtime.input("steps", [10]);
  assert.deepEqual(at(13), [1, 0, 0, 1]);
  assert.equal(runtime.load(graph, tracks), null);
  assert.deepEqual(at(13), [0, 0, 0, 1]);
  graph.operators.title.params.count = -1;
  assert.ok(validate(graph, tracks).errors.some(e => e.path === "operators.title.params.count"));
});
