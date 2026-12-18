import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const model = read("./FeatureShaders.fst");
const slide = read("./feature-shaders.js");
const shader = read("../../engine/assets/shaders/factory-burst.frag");

test("the F* model mirrors the factory burst slide and shader it verifies", () => {
  // A change to either source must update FeatureShaders.fst and re-run F*.
  for (const line of [
    "const QUEUE = 3, RUN = 4, BURST = 9",
    '{ label: "All to A", factories: 1 }',
    '{ label: "Split across A–C", factories: 3 }',
    "const accepted = (lane, group) => (group < LANES[lane].factories ? QUEUE : 0);",
    "const group = Math.floor(col / QUEUE), k = col % QUEUE;",
    "if (k >= accepted(lane, group)) return 4;",
    "return hours >= (k + 1) * RUN ? 3 : hours >= k * RUN ? 2 : 1;",
    "uniforms[`u_lane${lane}${g / QUEUE}`] = states.slice(g, g + QUEUE);",
  ]) assert.ok(slide.includes(line), `feature-shaders.js: ${line}`);
  for (const line of [
    "float group = floor(col / 3.0), k = col - group * 3.0;",
    "float row = p.y < 56.0 ? 0.0 : 1.0;",
    "float col = clamp(floor(p.x / 100.0), 0.0, 8.0);",
    "vec2 local = p - vec2(50.0 + col * 100.0, 28.0 + row * 56.0);",
    "float d = box(local, vec2(40.0, 19.0), 5.0);",
    "active = max(active, step(1.5, s) * step(s, 2.5));",
    "if (state > 0.5 && state < 1.5) {",
    "} else if (state > 1.5 && state < 2.5) {",
    "} else if (state > 2.5 && state < 3.5) {",
    "} else if (state > 3.5) {",
  ]) assert.ok(shader.includes(line), `factory-burst.frag: ${line}`);
  assert.match(model, /let queue : nat = 3\nlet run : nat = 4\nlet burst : nat = 9/);
  assert.doesNotMatch(model, /\b(?:admit|assume|admit_smt_queries)\b/);
});

test("F* verifies the factory burst shader decoding and queue model", t => {
  const fstar = process.env.FSTAR_EXE || "fstar.exe";
  const cache = mkdtempSync(join(tmpdir(), "cracktro-fstar-"));
  t.after(() => rmSync(cache, { recursive: true, force: true }));
  const result = spawnSync(fstar, ["--cache_dir", cache, "FeatureShaders.fst"], {
    cwd: new URL(".", import.meta.url), encoding: "utf8", timeout: 300000,
  });
  if (result.error?.code === "ENOENT") return t.skip("F* not installed (set FSTAR_EXE)");
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /All verification conditions discharged successfully/);
});
