import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadLayout } from "../build/layout.js";
import { loadSlides } from "../build/slides.js";
import { launchBrowser, loadPlaywright } from "./shoot.mjs";
import { runIntegratedVerification } from "./integrated.mjs";

test("integrated verifier captures a full-motion deck into a revision-bound bundle", async t => {
  const root = await mkdtemp(join(tmpdir(), "cracktro-integrated-browser-"));
  const outRoot = await mkdtemp(join(tmpdir(), "cracktro-integrated-browser-bundle-"));
  t.after(async () => {
    await rm(root, { recursive: true, force: true });
    await rm(outRoot, { recursive: true, force: true });
  });
  await mkdir(join(root, ".github"), { recursive: true });
  await writeFile(
    join(root, ".github/cracktro.md"),
    "---\ndeck: public/cracktro\nslides: slides.md\nurl: https://example.test/cracktro/\n---\n",
  );
  const scaffold = fileURLToPath(new URL("../scaffold.mjs", import.meta.url));
  const generated = spawnSync(process.execPath, [scaffold, "--minimal", "--modular"], { cwd: root, encoding: "utf8" });
  assert.equal(generated.status, 0, generated.stderr || generated.stdout);
  const layout = loadLayout(root);
  const slideIds = loadSlides(layout.slides).map(slide => slide.id);
  execFileSync("git", ["init", "--quiet"], { cwd: root });
  execFileSync("git", ["config", "user.name", "Cracktro Test"], { cwd: root });
  execFileSync("git", ["config", "user.email", "cracktro-test@example.test"], { cwd: root });
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["commit", "--quiet", "-m", "Fixture"], { cwd: root });
  const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const contextFile = join(outRoot, "context.json");
  await writeFile(contextFile, JSON.stringify({
    audience: "Integrated verifier test",
    previewInstructions: "Use the ephemeral local preview.",
    checks: [{ name: "node-version", argv: ["node", "--version"] }],
  }));
  const outDir = join(outRoot, sha);
  const testDeps = {
    liveness: records => ({
      complete: true,
      pass: true,
      content: records.length,
      live: records.length,
      simulations: 0,
      animations: 0,
      data: 0,
      longestQuiet: [],
      chartFailures: [],
      bands: [],
      inertBands: [],
    }),
  };
  try {
    const chromium = await loadPlaywright(root);
    const browser = await launchBrowser(chromium);
    await browser.close();
  } catch (error) {
    t.skip(`Browser prerequisite unavailable: ${error.message}`);
    return;
  }
  const report = await runIntegratedVerification({
    root,
    sha,
    ids: [slideIds[0]],
    serve: true,
    contextFile,
    outDir,
    mosaic: true,
    timeout: 30000,
  }, testDeps);
  assert.equal(report.status, "complete", JSON.stringify(report.firstFailure));
  assert.deepEqual((await readFile(report.artifacts.mosaic)).subarray(1, 4).toString(), "PNG");
  assert.equal(report.browser.status, "passed");
  assert.deepEqual(report.coverage.extracted, [slideIds[0]]);
  assert.deepEqual(report.coverage.captured, [slideIds[0]]);
  assert.ok(report.artifacts.reviewerInputs);
  assert.ok(report.artifacts.captures[slideIds[0]]);
  assert.ok((await readFile(report.artifacts.captures[slideIds[0]])).length > 0);
  assert.deepEqual(report.checks.map(check => check.status), ["passed"]);

  const extension = await runIntegratedVerification({
    root,
    sha,
    ids: null,
    all: true,
    serve: true,
    contextFile,
    outDir,
    extend: true,
    timeout: 30000,
  }, testDeps);
  assert.equal(extension.status, "complete", JSON.stringify(extension.firstFailure));
  assert.deepEqual(extension.coverage.extracted, slideIds);
  assert.deepEqual(extension.coverage.captured, slideIds);
  for (const id of slideIds) {
    assert.ok((await readFile(extension.artifacts.captures[id])).length > 0);
  }
});
