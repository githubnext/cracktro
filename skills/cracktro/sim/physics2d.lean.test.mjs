import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

test("Lean proves the motion lab experiments and generates the arithmetic and MathML sources used by the worker", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-physics-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const lean = (...args) => {
    const result = spawnSync("lean", ["-DwarningAsError=true", ...args], {
      cwd: new URL(".", import.meta.url), encoding: "utf8", env: { ...process.env, LEAN_PATH: dir },
    });
    if (result.error?.code === "ENOENT") {
      t.skip("Lean 4 not installed");
      return;
    }
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return result.stdout.replaceAll("\r\n", "\n");
  };
  if (lean("-o", join(dir, "Physics2D.olean"), "Physics2D.lean") === undefined) return;
  for (const slide of ["gravity", "collision", "links"]) lean(`examples/deck/${slide}.lean`);
  const source = readFileSync(new URL("../engine/physics2d.js", import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const generated = lean("--run", "GeneratePhysics.lean");
  assert.ok(generated && source.includes(generated), "Regenerate the physics laws as described in simulator.md");
});
