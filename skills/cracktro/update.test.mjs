import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ENGINE_DIR } from "./scaffold.mjs";
import { updateRuntime } from "./update.mjs";

function fixture(t, html) {
  const dir = mkdtempSync(join(tmpdir(), "cracktro update "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "index.html"), html);
  return dir;
}

function assertCurrent(dir, file) {
  assert.deepEqual(readFileSync(join(dir, file)), readFileSync(join(ENGINE_DIR, file)), file);
}

test("runtime refresh completes a standalone deck without rewriting authored files", t => {
  const html = '<script type="module" src="./runtime.js"></script><script type="module" src="./sim.js"></script>';
  const dir = fixture(t, html);
  writeFileSync(join(dir, "runtime.js"), "stale");
  writeFileSync(join(dir, "captions.js"), "keep captions");
  mkdirSync(join(dir, "sim"));
  writeFileSync(join(dir, "sim", "model.js"), "keep model");

  const output = execFileSync(process.execPath, [join(import.meta.dirname, "update.mjs"), dir], { encoding: "utf8" });
  assert.match(output, /updated \d+ runtime file/);
  for (const file of ["runtime.js", "operators/Ambient.js", "soundtrack.js", "sim.js", "knobs.js"]) assertCurrent(dir, file);
  assert.deepEqual(readFileSync(join(dir, "localization.js")), readFileSync(new URL("./build/localization.js", import.meta.url)),
    "standalone decks ship the implementation, not its source-checkout forwarding module");
  assert.equal(existsSync(join(dir, "graph.js")), false);
  assert.equal(readFileSync(join(dir, "index.html"), "utf8"), html);
  assert.equal(readFileSync(join(dir, "captions.js"), "utf8"), "keep captions");
  assert.equal(readFileSync(join(dir, "sim", "model.js"), "utf8"), "keep model");
  assert.deepEqual(updateRuntime(dir), []);
});

test("shared decks keep sharing core files unless they already have a local mirror", t => {
  const dir = fixture(t, '<script type="module" src="../shared/runtime.js"></script><script type="module" src="./sim.js"></script>');
  writeFileSync(join(dir, "sim.js"), "stale");
  assert.deepEqual(updateRuntime(dir, { sharedRuntime: true }), ["sim.js"]);
  assertCurrent(dir, "sim.js");
  assert.equal(existsSync(join(dir, "runtime.js")), false);
  assert.equal(existsSync(join(dir, "slide-worker.js")), false);

  writeFileSync(join(dir, "runtime.js"), "stale mirror");
  updateRuntime(dir, { sharedRuntime: true });
  assertCurrent(dir, "runtime.js");
  assertCurrent(dir, "operators/Ambient.js");
});

test("runtime refresh preserves authored viz.js and only upgrades a managed host", t => {
  const dir = fixture(t, '<script type="module" src="./runtime.js"></script><script type="module" src="./viz.js"></script><script type="module" src="./deck/viz.js"></script>');
  const host = join(dir, "viz.js"), helper = "window.drawLocalChart = () => {};";
  writeFileSync(host, helper);
  mkdirSync(join(dir, "deck"));
  writeFileSync(join(dir, "deck", "viz.js"), 'import "../viz.js?v=1";');
  writeFileSync(join(dir, "deck.js"), 'import "./deck/../viz.js";');
  updateRuntime(dir);
  updateRuntime(dir, { sharedRuntime: true });
  assert.equal(readFileSync(host, "utf8"), helper);
  assert.ok(!existsSync(join(dir, "viz-worker.js")));
  writeFileSync(join(dir, "runtime.js"), "unchanged on conflict");
  assert.throws(() => updateRuntime(dir, { selected: ["viz-flow"] }), /refusing to overwrite authored .*viz\.js/);
  writeFileSync(join(dir, "deck.js"), 'import "./viz.js"; CracktroViz.compute("sets", config);');
  assert.throws(() => updateRuntime(dir), /refusing to overwrite authored .*viz\.js/);
  assert.equal(readFileSync(join(dir, "runtime.js"), "utf8"), "unchanged on conflict");
  assert.equal(readFileSync(host, "utf8"), helper);
  writeFileSync(host, "// cracktro-runtime: viz.js\n// outdated host");
  updateRuntime(dir);
  assertCurrent(dir, "viz.js");
  assertCurrent(dir, "viz-worker.js");
});

test("an authored sketch.js is not a request to install the drawing engine", t => {
  const dir = fixture(t, '<script type="module" src="./runtime.js"></script><script type="module" src="./sketch.js"></script>');
  const host = join(dir, "sketch.js");
  writeFileSync(host, "// local illustration");
  updateRuntime(dir);
  assert.ok(!existsSync(join(dir, "sketch-geometry.js")));
  assert.throws(() => updateRuntime(dir, { selected: ["sketch"] }), /refusing to overwrite authored .*sketch\.js/);
  assert.equal(readFileSync(host, "utf8"), "// local illustration");
  writeFileSync(host, "// cracktro-runtime: sketch.js\n// outdated host");
  updateRuntime(dir);
  assertCurrent(dir, "sketch.js");
  assertCurrent(dir, "sketch-geometry.js");
});

test("a symlinked runtime destination fails before any runtime files are written", t => {
  const dir = fixture(t, '<script type="module" src="./runtime.js"></script>');
  writeFileSync(join(dir, "runtime.js"), "stale");
  const elsewhere = fixture(t, "not a runtime destination");
  try {
    symlinkSync(elsewhere, join(dir, "operators"), "junction");
  } catch (error) {
    if (error.code === "EPERM") return t.skip("cannot create symlinks");
    throw error;
  }
  assert.throws(() => updateRuntime(dir), /contains symbolic links: operators/);
  assert.equal(readFileSync(join(dir, "runtime.js"), "utf8"), "stale");
  assert.equal(existsSync(join(elsewhere, "index.js")), false);
});
