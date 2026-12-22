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
import { integratedHTML, parseCLI, runIntegratedVerification } from "./integrated.mjs";

const SHA = "a".repeat(40);

test("integrated browser bootstrap loads reviewed external scripts with data-only options", () => {
  const runner = new URL("https://example.test/.well-known/cracktro/integrated-runner.js");
  runner.searchParams.set("ids", JSON.stringify(["slide-a"]));
  runner.searchParams.set("post", "https://example.test/.well-known/cracktro/integrated-receive");
  runner.searchParams.set("timeout", "15000");
  const html = integratedHTML("<html><body></body></html>", "https://example.test/deck/", {
    ids: ["slide-a"],
    post: "https://example.test/.well-known/cracktro/integrated-receive",
    timeout: 15000,
  });
  const expectedHTML = [
    "<html><body>",
    '<script src="https://example.test/.well-known/cracktro/rank-extract.js"></script>',
    `<script src="${runner.href.replaceAll("&", "&amp;")}"></script>`,
    "</body></html>",
  ].join("");
  assert.equal(html, expectedHTML);
  assert.deepEqual(JSON.parse(runner.searchParams.get("ids")), ["slide-a"]);
  assert.equal(runner.searchParams.get("post"), "https://example.test/.well-known/cracktro/integrated-receive");
  assert.equal(runner.searchParams.get("timeout"), "15000");
});

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "cracktro-integrated-test-"));
  const outRoot = await mkdtemp(join(tmpdir(), "cracktro-integrated-bundle-"));
  t.after(async () => {
    await rm(root, { recursive: true, force: true });
    await rm(outRoot, { recursive: true, force: true });
  });
  await mkdir(join(root, ".github"), { recursive: true });
  await mkdir(join(root, "deck"));
  await writeFile(join(root, ".github/cracktro.md"), "---\ndeck: deck\nslides: slides.md\n---\n");
  await writeFile(join(root, "slides.md"), "# Test\n");
  await writeFile(join(root, "deck/deck.js"), "export const test = true;\n");
  const contextFile = join(root, "review-context.json");
  const context = {
    audience: "Test audience",
    previewInstructions: "Open the local preview.",
    policyDecisions: ["No ranking is stored."],
    checks: [{ name: "host-ci", argv: ["node", "checks.mjs"] }],
  };
  await writeFile(contextFile, JSON.stringify(context));
  const outDir = join(outRoot, SHA);
  const slides = [
    { id: "slide-a", frozen: false, summary: "A", captions: [], visualization: null },
    { id: "slide-b", frozen: false, summary: "B", captions: [], visualization: null },
  ];
  const deps = {
    gitState: async () => ({ head: SHA, status: "" }),
    loadLayout: () => ({ root, deck: join(root, "deck"), slides: join(root, "slides.md") }),
    loadSlides: () => slides,
    checkImages: () => ({ assets: [] }),
    signals: records => ({ records: records.map(record => ({ ...record, kind: "slide", flags: [] })), missing: [] }),
    liveness: (records, allSlides) => ({
      complete: allSlides.every(slide => records.some(record => record.id === slide.id)),
      pass: allSlides.every(slide => records.some(record => record.id === slide.id)),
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
    runChecks: async checks => {
      const checkDir = join(outDir, "checks");
      await mkdir(checkDir, { recursive: true });
      return Promise.all(checks.map(async ({ name }) => {
        const logPath = join(checkDir, `${name}.log`);
        await writeFile(logPath, "passed\n");
        return { name, status: "passed", exitCode: 0, logPath };
      }));
    },
    captureEvidence: async ({ ids, outDir: path }) => {
      const captureDir = join(path, "captures");
      await mkdir(captureDir, { recursive: true });
      const captures = {};
      for (const id of ids) {
        const capturePath = join(captureDir, `${id}.jpg`);
        await writeFile(capturePath, `jpeg:${id}`);
        captures[id] = capturePath;
      }
      return {
        records: ids.map((id, index) => ({
          id,
          index,
          final: "steps",
          motion: { reduced: false, accessibility: false },
          stepMotion: { changed: 0, moving: 0 },
          text: { first: "first", last: "last" },
        })),
        captures,
        indeterminate: [],
        url: "http://127.0.0.1:4329/deck/",
        browserVersion: "test-browser",
      };
    },
  };
  const options = {
    root,
    sha: SHA,
    ids: ["slide-a"],
    serve: true,
    contextFile,
    outDir,
    timeout: 1000,
  };
  return { root, outDir, options, deps, contextFile };
}

test("integrated CLI requires a full SHA, explicit scope, preview, and context", () => {
  const parsed = parseCLI([
    "--sha", SHA, "--ids", "slide-a,slide-b", "--url", "https://example.test/deck/",
    "--context", "/tmp/context.json",
  ]);
  assert.deepEqual(parsed.ids, ["slide-a", "slide-b"]);
  assert.throws(() => parseCLI(["--sha", "abc", "--all", "--serve", "--context", "context.json"]), /full 40-/);
  assert.throws(() => parseCLI(["--sha", SHA, "--all", "--ids", "slide-a", "--serve", "--context", "x"]), /exactly one/);
  assert.throws(() => parseCLI(["--sha", SHA, "--all", "--serve", "--url", "https://example.test", "--context", "x"]), /exactly one/);
});

test("check context rejects inline code and data URLs", async t => {
  const f = await fixture(t);
  const context = {
    audience: "Test",
    previewInstructions: "Preview is supplied.",
    checks: [{ name: "unsafe", argv: ["node", "-e", "process.exit(0)"] }],
  };
  await writeFile(f.contextFile, JSON.stringify(context));
  let ran = false;
  f.deps.runChecks = async () => { ran = true; return []; };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.match(report.firstFailure.message, /not inline code/);
  assert.equal(ran, false);
});

test("dirty or changed revisions block before checks and evidence capture", async t => {
  for (const [state, expected] of [
    [{ head: SHA, status: " M slides.md" }, /not clean/],
    [{ head: "b".repeat(40), status: "" }, /does not match/],
  ]) {
    const f = await fixture(t);
    let runs = 0;
    f.deps.gitState = async () => state;
    f.deps.runChecks = async () => { runs++; return []; };
    const report = await runIntegratedVerification(f.options, f.deps);
    assert.equal(report.status, "blocked");
    assert.match(report.firstFailure.message, expected);
    assert.deepEqual(report.checks.map(check => check.status), ["blocked"]);
    assert.equal(runs, 0);
  }
});

test("a HEAD change during verification blocks the captured evidence", async t => {
  const f = await fixture(t);
  let calls = 0;
  f.deps.gitState = async () => ({ head: ++calls === 1 ? SHA : "b".repeat(40), status: "" });
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.match(report.firstFailure.message, /HEAD changed during verification/);
});

test("missing browser evidence, reduced motion, and indeterminate frames fail closed", async t => {
  const missingBrowser = await fixture(t);
  missingBrowser.deps.captureEvidence = async () => { throw new Error("Playwright is not available."); };
  const blocked = await runIntegratedVerification(missingBrowser.options, missingBrowser.deps);
  assert.equal(blocked.status, "blocked");
  assert.match(blocked.firstFailure.message, /Playwright is not available/);
  assert.ok(blocked.artifacts.runLog);

  const reduced = await fixture(t);
  const capture = reduced.deps.captureEvidence;
  reduced.deps.captureEvidence = async input => {
    const result = await capture(input);
    result.records[0].motion.reduced = true;
    return result;
  };
  const reducedReport = await runIntegratedVerification(reduced.options, reduced.deps);
  assert.equal(reducedReport.status, "blocked");
  assert.match(reducedReport.firstFailure.message, /reduced motion/);

  const incomplete = await fixture(t);
  incomplete.deps.captureEvidence = async input => {
    const result = await capture(input);
    result.indeterminate = ["slide-a"];
    return result;
  };
  const incompleteReport = await runIntegratedVerification(incomplete.options, incomplete.deps);
  assert.equal(incompleteReport.status, "blocked");
  assert.match(incompleteReport.firstFailure.message, /indeterminate/);
});

test("required check failures are retained with exit codes while the runner gathers evidence", async t => {
  const f = await fixture(t);
  let captures = 0;
  f.deps.runChecks = async checks => {
    const checkDir = join(f.outDir, "checks");
    await mkdir(checkDir, { recursive: true });
    return Promise.all(checks.map(async ({ name }) => {
      const logPath = join(checkDir, `${name}.log`);
      await writeFile(logPath, "failed\n");
      return { name, status: "failed", exitCode: 2, logPath };
    }));
  };
  const capture = f.deps.captureEvidence;
  f.deps.captureEvidence = async input => { captures++; return capture(input); };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "failed");
  assert.equal(report.checks[0].exitCode, 2);
  assert.equal(captures, 1);
  assert.match(report.firstFailure.message, /host-ci/);
});

test("same-revision extension adds only uncovered slides and rejects changed settings", async t => {
  const f = await fixture(t);
  const first = await runIntegratedVerification(f.options, f.deps);
  assert.equal(first.status, "complete");
  assert.deepEqual(first.coverage.extracted, ["slide-a"]);
  assert.equal(first.liveness.status, "incomplete");

  const extension = await runIntegratedVerification({
    ...f.options,
    ids: null,
    all: true,
    extend: true,
  }, f.deps);
  assert.equal(extension.status, "complete");
  assert.deepEqual(extension.coverage.extracted, ["slide-a", "slide-b"]);
  assert.equal(extension.liveness.status, "passed");
  const reviewer = JSON.parse(await readFile(extension.artifacts.reviewerInputs, "utf8"));
  assert.deepEqual(reviewer.records.map(record => record.id), ["slide-a", "slide-b"]);

  const savedManifest = await readFile(join(f.outDir, "manifest.json"), "utf8");
  const mismatch = await runIntegratedVerification({
    ...f.options,
    ids: ["slide-a"],
    url: "https://other.example.test/deck/",
    serve: false,
    extend: true,
  }, f.deps);
  assert.equal(mismatch.status, "blocked");
  assert.match(mismatch.firstFailure.message, /settings differ/);
  assert.equal(await readFile(join(f.outDir, "manifest.json"), "utf8"), savedManifest);
});

test("same-revision extension rejects a different browser build", async t => {
  const f = await fixture(t);
  const first = await runIntegratedVerification(f.options, f.deps);
  assert.equal(first.status, "complete");
  const capture = f.deps.captureEvidence;
  f.deps.captureEvidence = async input => ({ ...(await capture(input)), browserVersion: "changed-browser" });
  const extension = await runIntegratedVerification({
    ...f.options,
    ids: null,
    all: true,
    extend: true,
  }, f.deps);
  assert.equal(extension.status, "blocked");
  assert.match(extension.firstFailure.message, /Browser version differs/);
  assert.deepEqual(extension.coverage.extracted, ["slide-a"]);
});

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
    timeout: 30000,
  });
  assert.equal(report.status, "complete", JSON.stringify(report.firstFailure));
  assert.equal(report.browser.status, "passed");
  assert.deepEqual(report.coverage.extracted, [slideIds[0]]);
  assert.deepEqual(report.coverage.captured, [slideIds[0]]);
  assert.ok(report.artifacts.reviewerInputs);
  assert.ok(report.artifacts.captures[slideIds[0]]);
  assert.ok((await readFile(report.artifacts.captures[slideIds[0]])).length > 0);
  assert.deepEqual(report.checks.map(check => check.status), ["passed"]);
});
