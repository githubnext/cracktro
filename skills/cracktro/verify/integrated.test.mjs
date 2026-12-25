import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { acceptReceiverWrite, integratedHTML, parseCLI, runIntegratedVerification, summarizeVerification } from "./integrated.mjs";
import { slideDigest } from "../card/handoff.mjs";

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

test("integrated receiver accepts only ordered, write-once runner artifacts", () => {
  const ids = ["slide-a", "slide-b"];
  const received = new Set();
  assert.equal(acceptReceiverWrite("/manifest.json", ids, received), null);
  assert.equal(acceptReceiverWrite("/slide-c.jpg", ids, received), null);
  assert.equal(acceptReceiverWrite("/slide-a.jpg", ids, received), null);
  assert.equal(acceptReceiverWrite("/records.json", ids, received), "records.json");
  assert.equal(acceptReceiverWrite("/records.json", ids, received), null);
  assert.equal(acceptReceiverWrite("/slide-a.jpg", ids, received), "slide-a.jpg");
  assert.equal(acceptReceiverWrite("/slide-a.jpg", ids, received), null);
  assert.equal(acceptReceiverWrite("/capture-result.json", ids, received), "capture-result.json");
  assert.equal(acceptReceiverWrite("/error.json", ids, received), null);
  assert.equal(acceptReceiverWrite("/slide-b.jpg", ids, received), null);
});

async function fixture(t, { slides: fixtureSlides, deckAtRoot = false } = {}) {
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
  if (deckAtRoot) await writeFile(join(root, "deck.js"), "export const test = true;\n");
  const contextFile = join(root, "review-context.json");
  const context = {
    audience: "Test audience",
    previewInstructions: "Open the local preview.",
    policyDecisions: ["No ranking is stored."],
    checks: [{ name: "host-ci", argv: ["node", "checks.mjs"] }],
  };
  await writeFile(contextFile, JSON.stringify(context));
  const outDir = join(outRoot, SHA);
  const slides = fixtureSlides ?? [
    { id: "slide-a", frozen: false, summary: "A", captions: [], visualization: null },
    { id: "slide-b", frozen: false, summary: "B", captions: [], visualization: null },
  ];
  const livenessCalls = [];
  const deps = {
    gitState: async () => ({ head: SHA, status: "" }),
    loadLayout: () => ({ root, deck: deckAtRoot ? root : join(root, "deck"), slides: join(root, "slides.md") }),
    loadSlides: () => slides,
    verifyRevisionInput: async () => {},
    checkImages: () => ({ assets: [] }),
    signals: records => ({
      records: records.map(record => ({
        ...record,
        fingerprint: record.id === "slide-a" ? "a".repeat(12) : "b".repeat(12),
        kind: "slide",
        flags: [],
      })),
      missing: [],
    }),
    liveness: (records, allSlides, metaphors) => {
      livenessCalls.push({ ids: records.map(record => record.id), metaphors });
      return {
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
      };
    },
    runChecks: async (checks, _root, path = outDir) => {
      const checkDir = join(path, "checks");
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
          chartMotion: { total: 1, animated: 1 },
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
  return { root, outRoot, outDir, options, deps, contextFile, slides, livenessCalls };
}

test("integrated CLI requires a full SHA, explicit scope, preview, and context", () => {
  const parsed = parseCLI([
    "--sha", SHA, "--ids", "slide-a,slide-b", "--url", "https://example.test/deck/",
    "--context", "/tmp/context.json",
  ]);
  assert.deepEqual(parsed.ids, ["slide-a", "slide-b"]);
  const args = ["--sha", SHA, "--all", "--serve", "--context", "context.json"];
  assert.deepEqual(parseCLI([...args, "."]), parseCLI(args));
  assert.throws(() => parseCLI([...args, "--root", "other", "."]), /positional/);
  assert.throws(() => parseCLI([...args, "other"]), /positional/);
  assert.throws(() => parseCLI(["--sha", "abc", "--all", "--serve", "--context", "context.json"]), /full 40-/);
  assert.throws(() => parseCLI(["--sha", SHA, "--all", "--ids", "slide-a", "--serve", "--context", "x"]), /exactly one/);
  assert.throws(() => parseCLI(["--sha", SHA, "--all", "--serve", "--url", "https://example.test", "--context", "x"]), /exactly one/);
});

test("built-in consumer CI needs no host spec and preserves explicit host checks", async t => {
  const f = await fixture(t);
  const context = JSON.parse(await readFile(f.contextFile, "utf8"));
  context.checks.unshift("consumer-ci");
  await writeFile(f.contextFile, JSON.stringify(context));
  const run = f.deps.runChecks;
  let observed;
  f.deps.runChecks = (checks, ...rest) => {
    observed = checks;
    return run(checks, ...rest);
  };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "complete");
  assert.deepEqual(observed, [
    { name: "consumer-ci", argv: [process.execPath, fileURLToPath(new URL("./ci.mjs", import.meta.url)), "--serve"] },
    context.checks[1],
  ]);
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

test("inline checks reject attached Node eval and combined shell flags", async t => {
  for (const argv of [
    ["node", "--eval=process.exit(0)"],
    ["bash", "-lc", "exit 0"],
    ["sh", "-lc", "exit 0"],
    ["cmd.exe", "/cdir"],
  ]) {
    const f = await fixture(t);
    await writeFile(f.contextFile, JSON.stringify({
      audience: "Test",
      previewInstructions: "Preview is supplied.",
      checks: [{ name: "unsafe", argv }],
    }));
    let ran = false;
    f.deps.runChecks = async () => { ran = true; return []; };
    const report = await runIntegratedVerification(f.options, f.deps);
    assert.equal(report.status, "blocked", argv.join(" "));
    assert.match(report.firstFailure.message, /not inline code/);
    assert.equal(ran, false);
  }
});

test("URL previews are blocked for revision-bound verification", async t => {
  const f = await fixture(t);
  f.options.serve = false;
  f.options.url = "https://example.test/deck/";
  let runs = 0;
  f.deps.runChecks = async () => { runs++; return []; };
  f.deps.captureEvidence = async () => { runs++; return {}; };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.match(report.firstFailure.message, /cannot be verified against checkout content/);
  assert.equal(runs, 0);
});

test("bundle output is rejected anywhere inside the Git top-level, not just a nested layout root", async t => {
  const f = await fixture(t);
  f.deps.gitRoot = async () => f.root;
  f.options.root = join(f.root, "nested-layout");
  f.options.outDir = join(f.root, "outside-nested-layout");
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.match(report.firstFailure.message, /outside the repository worktree/);
});

test("dirty or changed revisions block before checks and evidence capture", async t => {
  for (const [state, expected] of [
    [{ head: SHA, status: " M slides.md" }, /not clean/],
    [{ head: SHA, status: "?? .cracktro-work/stories/deck.json" }, /Move private .*scratch/],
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
  const signals = f.deps.signals;
  f.deps.signals = input => ({
    records: signals(input).records.map(row => ({ ...row, band: row.id === "slide-a" ? "../intro" : "finale" })),
    missing: [],
  });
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
  const bands = summarizeVerification(extension, f.options).artifacts.reviewBands;
  assert.deepEqual(bands.map(({ band, ids }) => [band, ids]), [["../intro", ["slide-a"]], ["finale", ["slide-b"]]]);
  for (const [index, { path }] of bands.entries()) {
    assert.equal(path, join(f.outDir, `review-band-${index + 1}.json`));
    const packet = JSON.parse(await readFile(path, "utf8"));
    assert.deepEqual(packet, { ...reviewer, records: [reviewer.records[index]] });
    assert.equal(await readFile(packet.records[0].rendered, "utf8"), `jpeg:${packet.records[0].id}`);
  }
  assert.deepEqual(reviewer.records.map(record => record.id), ["slide-a", "slide-b"]);
  assert.deepEqual(reviewer.records[0].chartMotion, { total: 1, animated: 1 });
  assert.deepEqual(reviewer.records.map(({ revision, fingerprint }) => ({ revision, fingerprint })), [
    { revision: SHA, fingerprint: "a".repeat(12) },
    { revision: SHA, fingerprint: "b".repeat(12) },
  ]);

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

test("reviewer input does not expose a fingerprint for an unresolved record", async t => {
  const f = await fixture(t);
  f.deps.signals = records => ({
    records: records.map(record => ({
      ...record,
      fingerprint: "c".repeat(12),
      unresolved: true,
      kind: "slide",
      flags: [],
    })),
    missing: [],
  });

  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "complete");
  const reviewer = JSON.parse(await readFile(report.artifacts.reviewerInputs, "utf8"));
  assert.equal(reviewer.records[0].revision, SHA);
  assert.equal(reviewer.records[0].unresolved, true);
  assert.equal("fingerprint" in reviewer.records[0], false);
});

test("installed verifier sources are bound to extensions and rechecked after capture", async t => {
  const f = await fixture(t);
  let fingerprint = "installed-sources-v1";
  f.deps.verificationSourcesFingerprint = async () => fingerprint;
  const first = await runIntegratedVerification(f.options, f.deps);
  assert.equal(first.status, "complete");

  fingerprint = "installed-sources-v2";
  const extension = await runIntegratedVerification({
    ...f.options,
    ids: null,
    all: true,
    extend: true,
  }, f.deps);
  assert.equal(extension.status, "blocked");
  assert.match(extension.firstFailure.message, /inputs or render settings differ/);

  const changedDuringCapture = await fixture(t);
  let captureFingerprint = "installed-sources-v1";
  changedDuringCapture.deps.verificationSourcesFingerprint = async () => captureFingerprint;
  const capture = changedDuringCapture.deps.captureEvidence;
  changedDuringCapture.deps.captureEvidence = async input => {
    const evidence = await capture(input);
    captureFingerprint = "installed-sources-v2";
    return evidence;
  };
  const changed = await runIntegratedVerification(changedDuringCapture.options, changedDuringCapture.deps);
  assert.equal(changed.status, "blocked");
  assert.match(changed.firstFailure.message, /sources changed during verification/);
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

test("extension rejects altered extract and capture artifacts", async t => {
  for (const artifact of ["extract", "capture"]) {
    const f = await fixture(t);
    const first = await runIntegratedVerification(f.options, f.deps);
    assert.equal(first.status, "complete");
    const savedManifest = await readFile(join(f.outDir, "manifest.json"), "utf8");
    const logPath = first.artifacts.logs["host-ci"];
    const savedLog = await readFile(logPath, "utf8");
    if (artifact === "extract") {
      await writeFile(first.artifacts.extract, `${await readFile(first.artifacts.extract, "utf8")}tampered`);
    } else {
      await writeFile(first.artifacts.captures["slide-a"], "changed capture");
    }
    const extension = await runIntegratedVerification({
      ...f.options,
      ids: null,
      all: true,
      extend: true,
    }, f.deps);
    assert.equal(extension.status, "blocked");
    assert.match(extension.firstFailure.message, /unreadable or has changed/);
    assert.equal(await readFile(join(f.outDir, "manifest.json"), "utf8"), savedManifest);
    assert.equal(await readFile(logPath, "utf8"), savedLog);
  }
});

test("unreadable reused captures block an extension", async t => {
  const f = await fixture(t);
  const first = await runIntegratedVerification(f.options, f.deps);
  assert.equal(first.status, "complete");
  const reusedCapture = first.artifacts.captures["slide-a"];
  let reads = 0;
  f.deps.fs = {
    readFile: async (path, ...args) => {
      if (path === reusedCapture && ++reads === 2) {
        const error = new Error("Permission denied");
        error.code = "EACCES";
        throw error;
      }
      return readFile(path, ...args);
    },
    writeFile,
    mkdir,
    chmod: async () => {},
    stat: async path => ({ size: (await readFile(path)).length }),
    access: async path => readFile(path),
  };
  const extension = await runIntegratedVerification({
    ...f.options,
    ids: null,
    all: true,
    extend: true,
  }, f.deps);
  assert.equal(extension.status, "blocked");
  assert.match(extension.firstFailure.message, /Permission denied/);
});

test("failed extension keeps the prior manifest and check logs unchanged", async t => {
  const f = await fixture(t);
  const first = await runIntegratedVerification(f.options, f.deps);
  assert.equal(first.status, "complete");
  const canonicalManifest = await readFile(join(f.outDir, "manifest.json"), "utf8");
  const history = await readFile(first.artifacts.runLog, "utf8");
  const logPath = first.artifacts.logs["host-ci"];
  const canonicalLog = await readFile(logPath, "utf8");
  f.deps.captureEvidence = async () => { throw new Error("capture failed during extension"); };
  const extension = await runIntegratedVerification({
    ...f.options,
    ids: null,
    all: true,
    extend: true,
  }, f.deps);
  assert.equal(extension.status, "blocked");
  assert.match(extension.firstFailure.message, /capture failed during extension/);
  assert.equal(await readFile(first.artifacts.runLog, "utf8"), history);
  const attempt = await readFile(extension.artifacts.runLog, "utf8");
  assert.ok(attempt.startsWith(history));
  assert.equal(JSON.parse(attempt.slice(history.length)).status, "blocked");
  assert.equal(await readFile(join(f.outDir, "manifest.json"), "utf8"), canonicalManifest);
  assert.equal(await readFile(logPath, "utf8"), canonicalLog);
});

test("extension sorts merged records into slide-list order", async t => {
  const f = await fixture(t, {
    slides: ["slide-a", "slide-b", "slide-c"].map(id => ({
      id, frozen: false, summary: id, captions: [], visualization: null,
    })),
  });
  const first = await runIntegratedVerification({ ...f.options, ids: ["slide-b"] }, f.deps);
  assert.equal(first.status, "complete");
  const prior = await readFile(first.artifacts.runLog, "utf8");
  const extension = await runIntegratedVerification({
    ...f.options,
    ids: null,
    all: true,
    extend: true,
  }, f.deps);
  assert.equal(extension.status, "complete");
  const ids = ["slide-a", "slide-b", "slide-c"];
  const history = await readFile(extension.artifacts.runLog, "utf8");
  assert.ok(history.startsWith(prior));
  assert.deepEqual(history.trimEnd().split("\n").map(line => JSON.parse(line).requested), [["slide-b"], ids]);
  assert.deepEqual(JSON.parse(await readFile(extension.artifacts.extract, "utf8")).map(record => record.id), ids);
  assert.deepEqual(JSON.parse(await readFile(extension.artifacts.reviewerInputs, "utf8")).records.map(record => record.id), ids);
  assert.deepEqual(f.livenessCalls.at(-1).ids, ids);
});

test("indeterminate extraction records are rejected", async t => {
  const f = await fixture(t);
  const capture = f.deps.captureEvidence;
  f.deps.captureEvidence = async input => {
    const result = await capture(input);
    result.records[0].final = "indeterminate";
    return result;
  };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.match(report.firstFailure.message, /Indeterminate extraction frame/);
});

test("image provenance is enforced and registered image IDs reach reviewer input", async t => {
  const matching = await fixture(t);
  matching.deps.checkImages = () => ({
    assets: [{ id: "asset-a", slides: ["slide-a"] }],
  });
  const captureMatching = matching.deps.captureEvidence;
  matching.deps.captureEvidence = async input => {
    const result = await captureMatching(input);
    result.records[0].images = ["asset-a"];
    return result;
  };
  const complete = await runIntegratedVerification(matching.options, matching.deps);
  assert.equal(complete.status, "complete");
  const reviewer = JSON.parse(await readFile(complete.artifacts.reviewerInputs, "utf8"));
  assert.deepEqual(reviewer.records[0].images, ["asset-a"]);

  const mismatching = await fixture(t);
  mismatching.deps.checkImages = matching.deps.checkImages;
  const captureMismatching = mismatching.deps.captureEvidence;
  mismatching.deps.captureEvidence = async input => {
    const result = await captureMismatching(input);
    result.records[0].images = ["unregistered-image"];
    return result;
  };
  const rejected = await runIntegratedVerification(mismatching.options, mismatching.deps);
  assert.equal(rejected.status, "blocked");
  assert.match(rejected.firstFailure.message, /missing-provenance/);
});

function metaphorPass() {
  const scores = { fidelity: 2, clarity: 2, familiarity: 2, feasibility: 2 };
  return {
    version: 1,
    deck: "test",
    revision: SHA,
    bands: [{
      id: "test-band",
      substantive: true,
      processes: ["queues form"],
      mechanism: "capacity limits throughput",
      candidates: ["custom:queues", "custom:reservoirs", "custom:signals"].map(metaphor => ({
        metaphor,
        scores,
        breaks: "The model omits individual intent.",
      })),
      selected: "custom:queues",
      engine: "pipeline",
      prediction: "A bottleneck increases waiting.",
      intervention: "Add capacity.",
      observable: "Queue length.",
      slides: ["slide-a"],
    }],
  };
}

test("metaphor passes are validated, applied to liveness, and fingerprinted for extension", async t => {
  const f = await fixture(t);
  const metaphorsFile = join(f.root, "metaphors.json");
  const pass = metaphorPass();
  await writeFile(metaphorsFile, JSON.stringify(pass));
  const options = { ...f.options, metaphorsFile };
  const first = await runIntegratedVerification(options, f.deps);
  assert.equal(first.status, "complete");
  assert.deepEqual(f.livenessCalls[0].metaphors, pass);

  pass.bands[0].prediction = "Waiting grows with utilization.";
  await writeFile(metaphorsFile, JSON.stringify(pass));
  const extension = await runIntegratedVerification({
    ...options,
    ids: null,
    all: true,
    extend: true,
  }, f.deps);
  assert.equal(extension.status, "blocked");
  assert.match(extension.firstFailure.message, /inputs or render settings differ/);

  const invalid = await fixture(t);
  const invalidFile = join(invalid.root, "invalid-metaphors.json");
  await writeFile(invalidFile, JSON.stringify({ version: 1 }));
  const rejected = await runIntegratedVerification({
    ...invalid.options,
    metaphorsFile: invalidFile,
  }, invalid.deps);
  assert.equal(rejected.status, "blocked");
  assert.match(rejected.firstFailure.message, /Invalid metaphor pass/);
});

test("failure messages are capped while run logs retain full detail", async t => {
  const f = await fixture(t);
  const detail = "browser console failure\n".repeat(150);
  f.deps.captureEvidence = async () => { throw new Error(detail); };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.ok(report.firstFailure.message.length <= 1000);
  const log = await readFile(report.artifacts.runLog, "utf8");
  assert.equal(log.split("\n").length, 2);
  assert.deepEqual(JSON.parse(log).failures, [{ kind: "blocked", message: detail }]);
});

test("revision blockers take precedence over failed checks and preserve check results", async t => {
  const f = await fixture(t);
  let stateCalls = 0;
  f.deps.gitState = async () => ({
    head: ++stateCalls === 1 ? SHA : "b".repeat(40),
    status: "",
  });
  f.deps.runChecks = async (checks, _root, path) => {
    const logPath = join(path, "checks", "host-ci.log");
    await mkdir(join(path, "checks"), { recursive: true });
    await writeFile(logPath, "check failed\n");
    return [{ name: "host-ci", status: "failed", exitCode: 2, logPath }];
  };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.equal(report.checks[0].status, "failed");
  assert.match(report.firstFailure.message, /Required check "host-ci"/);
  assert.equal(report.firstFailure.kind, "failed");
});

test("Chrome launch argument changes prevent bundle extension", async t => {
  const f = await fixture(t);
  const previous = process.env.CRACKTRO_SHOOT_CHROME_ARGS;
  try {
    process.env.CRACKTRO_SHOOT_CHROME_ARGS = "--disable-gpu --force-color-profile=srgb";
    const first = await runIntegratedVerification(f.options, f.deps);
    assert.equal(first.status, "complete");
    process.env.CRACKTRO_SHOOT_CHROME_ARGS = "--disable-gpu --force-color-profile=display-p3";
    const extension = await runIntegratedVerification({
      ...f.options,
      ids: null,
      all: true,
      extend: true,
    }, f.deps);
    assert.equal(extension.status, "blocked");
    assert.match(extension.firstFailure.message, /inputs or render settings differ/);
  } finally {
    if (previous === undefined) delete process.env.CRACKTRO_SHOOT_CHROME_ARGS;
    else process.env.CRACKTRO_SHOOT_CHROME_ARGS = previous;
  }
});

test("changes under an in-deck skills directory invalidate the revision-bound run", async t => {
  const f = await fixture(t, { deckAtRoot: true });
  const input = join(f.root, "skills", "slides", "part.js");
  await mkdir(join(f.root, "skills", "slides"), { recursive: true });
  await writeFile(input, "export const slide = 'before';\n");
  const capture = f.deps.captureEvidence;
  f.deps.captureEvidence = async options => {
    const evidence = await capture(options);
    await writeFile(input, "export const slide = 'after';\n");
    return evidence;
  };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.match(report.firstFailure.message, /Layout, slide, or deck inputs changed/);
});

test("generated output directories are excluded from layout inputs", async t => {
  const f = await fixture(t);
  const outputs = ["dist", "build", "out"];
  for (const name of outputs) {
    const directory = join(f.root, "deck", name);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "generated.js"), "before\n");
  }
  const capture = f.deps.captureEvidence;
  f.deps.captureEvidence = async input => {
    const evidence = await capture(input);
    for (const name of outputs) await writeFile(join(f.root, "deck", name, "generated.js"), "after\n");
    return evidence;
  };
  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "complete", JSON.stringify(report.firstFailure));
});

test("ignored render inputs not present in the requested revision are rejected", async t => {
  const f = await fixture(t);
  await writeFile(join(f.root, ".gitignore"), "deck/ignored-slide.js\n");
  execFileSync("git", ["init", "--quiet"], { cwd: f.root });
  execFileSync("git", ["config", "user.name", "Cracktro Test"], { cwd: f.root });
  execFileSync("git", ["config", "user.email", "cracktro-test@example.test"], { cwd: f.root });
  execFileSync("git", ["add", "-A"], { cwd: f.root });
  execFileSync("git", ["commit", "--quiet", "-m", "Fixture"], { cwd: f.root });
  f.options.sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: f.root, encoding: "utf8" }).trim();
  f.deps.gitRoot = async () => f.root;
  f.deps.gitState = undefined;
  f.deps.verifyRevisionInput = undefined;
  await writeFile(join(f.root, "deck/ignored-slide.js"), "export const slide = 'unrevisioned';\n");
  let captures = 0;
  const capture = f.deps.captureEvidence;
  f.deps.captureEvidence = async input => { captures++; return capture(input); };

  const report = await runIntegratedVerification(f.options, f.deps);
  assert.equal(report.status, "blocked");
  assert.match(report.firstFailure.message, /not present in the requested revision/);
  assert.equal(captures, 0);
});

test("split slide sources and reference registries outside the deck are fingerprinted", async t => {
  for (const input of ["split-slide", "reference-registry"]) {
    const f = await fixture(t);
    const external = join(f.outRoot, "external-layout");
    const slidesFile = join(external, "slides.md");
    const slideParts = join(external, "slides");
    const references = join(external, "references");
    await mkdir(slideParts, { recursive: true });
    await mkdir(references, { recursive: true });
    await writeFile(slidesFile, [
      "<!-- cracktro:slides -->",
      "- [slide-a](slides/slide-a.md)",
      "- [slide-b](slides/slide-b.md)",
      "",
    ].join("\n"));
    const splitFile = join(slideParts, "slide-a.md");
    const registryFile = join(references, "refs.json");
    await writeFile(splitFile, "slide source before\n");
    await writeFile(join(slideParts, "slide-b.md"), "second slide source\n");
    await writeFile(registryFile, "[]\n");
    f.deps.loadLayout = () => ({
      root: f.root,
      deck: join(f.root, "deck"),
      slides: slidesFile,
    });
    const target = input === "split-slide" ? splitFile : registryFile;
    const capture = f.deps.captureEvidence;
    f.deps.captureEvidence = async options => {
      const evidence = await capture(options);
      await writeFile(target, "changed after capture\n");
      return evidence;
    };
    const report = await runIntegratedVerification(f.options, f.deps);
    assert.equal(report.status, "blocked", input);
    assert.match(report.firstFailure.message, /Layout, slide, or deck inputs changed/, input);
  }
});

test("integrated CLI validates producer receipt scope and compact output flags", () => {
  const parsed = parseCLI(["--sha", SHA, "--ids", "slide-a", "--serve", "--context", "c.json",
    "--receipts", "/tmp/receipts", "--mosaic", "--summary"]);
  assert.equal(parsed.receipts, "/tmp/receipts");
  assert.equal(parsed.receiptIds, null);
  assert.equal(parsed.mosaic, true);
  assert.equal(parsed.summary, true);
  assert.throws(() => parseCLI(["--sha", SHA, "--all", "--serve", "--context", "c.json", "--receipts", "r"]), /--receipt-ids/);
  assert.throws(() => parseCLI(["--sha", SHA, "--all", "--serve", "--context", "c.json", "--receipt-ids", "a"]), /requires --receipts/);
  assert.deepEqual(parseCLI(["--sha", SHA, "--all", "--serve", "--context", "c.json", "--receipts", "r",
    "--receipt-ids", "slide-a,slide-b"]).receiptIds, ["slide-a", "slide-b"]);
});

async function writeReceipt(f, dir, id, override = {}) {
  await mkdir(dir, { recursive: true });
  const slide = f.slides.find(item => item.id === id);
  const digest = slideDigest(join(f.root, "deck"), slide);
  await writeFile(join(dir, `${id}.json`), JSON.stringify({ id, status: "pass", digest, ...override }));
}

test("missing or stale producer receipts fail before checks and capture", async t => {
  const f = await fixture(t);
  const receipts = join(f.outRoot, "receipts");
  let calls = 0;
  const checks = f.deps.runChecks, capture = f.deps.captureEvidence;
  f.deps.runChecks = async (...args) => { calls++; return checks(...args); };
  f.deps.captureEvidence = async input => { calls++; return capture(input); };
  const missing = await runIntegratedVerification({ ...f.options, receipts }, f.deps);
  assert.equal(missing.status, "failed");
  assert.match(missing.firstFailure.message, /#slide-a: missing finish receipt/);
  assert.equal(calls, 0);
  const summary = summarizeVerification(missing);
  assert.equal(summary.checks.receipts, "failed");
  assert.equal(summary.nextAction, "targeted-repair");
  assert.equal(summary.deliveryReady, false);

  const g = await fixture(t);
  const staleDir = join(g.outRoot, "receipts");
  await writeReceipt(g, staleDir, "slide-a", { digest: "0".repeat(64) });
  const stale = await runIntegratedVerification({ ...g.options, receipts: staleDir }, g.deps);
  assert.equal(stale.status, "failed");
  assert.match(stale.firstFailure.message, /#slide-a: stale finish receipt/);
});

test("passing verification needs independent review and never approves delivery", async t => {
  const f = await fixture(t);
  const receipts = join(f.outRoot, "receipts");
  await writeReceipt(f, receipts, "slide-a");
  await writeReceipt(f, receipts, "slide-b");
  const report = await runIntegratedVerification({ ...f.options, ids: ["slide-a", "slide-b"], receipts }, f.deps);
  assert.equal(report.status, "complete");
  assert.equal(report.receipts.status, "passed");
  const summary = summarizeVerification(report, f.options);
  assert.equal(summary.status, "needs-review");
  assert.equal(summary.nextAction, "independent-review");
  assert.equal(summary.deliveryReady, false);
  assert.deepEqual(summary.changedIds, ["slide-a", "slide-b"]);
  assert.deepEqual(summary.checks, { receipts: "passed", "host-ci": "passed", browser: "passed", liveness: "passed" });
  assert.equal(summary.artifacts.manifest, join(f.outDir, "manifest.json"));
  const liveness = JSON.parse(await readFile(summary.artifacts.liveness, "utf8"));
  assert.equal(liveness.revision, SHA);
  assert.equal(liveness.pass, true);
  assert.ok(summary.artifacts.review && summary.artifacts.extract);
  const records = JSON.parse(await readFile(summary.artifacts.records, "utf8"));
  assert.ok(Array.isArray(records), "rank --records and packets.mjs review take the plain signals array");
  assert.deepEqual(records.map(record => record.id), ["slide-a", "slide-b"]);
});

test("failed checks keep their log path in the summary", async t => {
  const f = await fixture(t);
  f.deps.runChecks = async (checks, root, outDir) => Promise.all(checks.map(async check => {
    const logPath = join(outDir, `${check.name}.log`);
    await writeFile(logPath, "overflow: title\n");
    return { ...check, status: "failed", exitCode: 1, logPath };
  }));
  const summary = summarizeVerification(await runIntegratedVerification(f.options, f.deps));
  assert.equal(summary.status, "failed");
  assert.match(summary.failures[0].log, /host-ci\.log$/);
});

test("revision mismatches and browser failures summarize as blockers", async t => {
  const f = await fixture(t);
  f.deps.gitState = async () => ({ head: "b".repeat(40), status: "" });
  const summary = summarizeVerification(await runIntegratedVerification(f.options, f.deps));
  assert.equal(summary.status, "blocked");
  assert.equal(summary.nextAction, "resolve-blocker");
  assert.match(summary.failures[0].message, /HEAD does not match/);

  const g = await fixture(t);
  g.deps.captureEvidence = async () => { throw new Error("Playwright is not available."); };
  const browser = summarizeVerification(await runIntegratedVerification(g.options, g.deps));
  assert.equal(browser.status, "blocked");
  assert.equal(browser.checks.browser, "blocked");
});

test("failed full-deck liveness summarizes as a repair, not review", async t => {
  const f = await fixture(t);
  const pulse = f.deps.liveness;
  f.deps.liveness = (...args) => ({ ...pulse(...args), pass: false, chartFailures: ["slide-a"] });
  const report = await runIntegratedVerification({ ...f.options, ids: ["slide-a", "slide-b"] }, f.deps);
  const summary = summarizeVerification(report);
  assert.equal(summary.status, "failed");
  assert.equal(summary.checks.liveness, "failed");
  assert.equal(summary.nextAction, "targeted-repair");
});

test("impacted mosaics come from this run's captures and skip reference-only changes", async t => {
  const f = await fixture(t);
  const capture = f.deps.captureEvidence;
  let requested;
  f.deps.captureEvidence = async input => {
    requested = input.mosaic;
    const result = await capture(input);
    const mosaic = join(input.outDir, "captures", "impacted.png");
    await writeFile(mosaic, "png");
    return { ...result, mosaic };
  };
  const report = await runIntegratedVerification({ ...f.options, mosaic: true }, f.deps);
  assert.equal(requested, true);
  assert.equal(report.status, "complete");
  assert.match(summarizeVerification(report).artifacts.mosaic, /impacted\.png$/);

  const g = await fixture(t);
  const references = g.deps.captureEvidence;
  g.deps.captureEvidence = async input => ({ ...(await references(input)), mosaic: null });
  const skipped = await runIntegratedVerification({ ...g.options, mosaic: true }, g.deps);
  assert.equal(skipped.status, "complete");
  assert.match(skipped.mosaic, /skipped/);
  assert.equal(skipped.artifacts.mosaic, undefined);
});
