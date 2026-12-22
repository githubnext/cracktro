#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, closeSync, createReadStream, openSync } from "node:fs";
import {
  access,
  chmod,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { deckSource, findLayoutRoot, loadLayout } from "../build/layout.js";
import { loadSlides } from "../build/slides.js";
import { checkImages } from "../build/images.js";
import { extractErrors, liveness, rankingURL, signals } from "../story/rank.mjs";
import { decode as decodeReceivedBody, fileName } from "../story/receive.mjs";
import { startPreview } from "../serve.mjs";
import { launchBrowser, loadPlaywright } from "./shoot.mjs";

const SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i;
const ID = /^[\w.-]+$/;
const INLINE_FLAGS = {
  node: new Set(["-e", "--eval", "-p", "--print"]),
  nodejs: new Set(["-e", "--eval", "-p", "--print"]),
  bash: new Set(["-c", "--command"]),
  sh: new Set(["-c", "--command"]),
  zsh: new Set(["-c", "--command"]),
  dash: new Set(["-c"]),
  fish: new Set(["-c", "--command"]),
  python: new Set(["-c", "-"]),
  python3: new Set(["-c", "-"]),
  ruby: new Set(["-e", "--eval", "-"]),
  perl: new Set(["-e", "-E", "-"]),
  php: new Set(["-r", "-R", "-a"]),
  powershell: new Set(["-command", "-c", "-encodedcommand"]),
  pwsh: new Set(["-command", "-c", "-encodedcommand"]),
  cmd: new Set(["/c", "/k"]),
  deno: new Set(["eval", "-e", "--eval"]),
  bun: new Set(["-e", "--eval"]),
};
export const HELP = `Usage: node <skill-dir>/verify/integrated.mjs --sha <full-commit-sha> (--ids a,b | --all) (--serve | --url <url>) --context <json-file> [options]

Run revision-bound, read-only integrated verification and package Story Rank
evidence in a private directory. The context JSON supplies audience,
previewInstructions, policyDecisions, and required deterministic checks:

  {
    "audience": "The intended audience",
    "previewInstructions": "Host-specific preview notes",
    "policyDecisions": ["Relevant decisions"],
    "checks": [
      { "name": "consumer-ci", "argv": ["node", "checks/ci.mjs"] }
    ]
  }

Checks run sequentially from the repository root without a shell. Use only
trusted check programs. Output goes to the private bundle, never the worktree.

  --root <dir>       Repository root (default: nearest layout root)
  --sha <sha>        Full 40- or 64-character commit SHA
  --ids <ids>        Comma-separated changed slide IDs
  --all              Extract and capture every non-frozen slide
  --serve            Start an ephemeral local layout preview
  --url <url>        Existing HTTP(S) preview URL
  --context <file>   JSON reviewer context and required check commands
  --out <directory>  Private bundle directory (default: OS temp/cracktro-integrated/<sha>)
  --extend            Add uncovered IDs to a complete same-revision bundle
  --timeout <ms>     Browser/check timeout (default: 60000)
  --help             Show this help

Exit 0 only for complete passing evidence; 1 for failed or blocked verification.
`;

function hash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function safeId(id) {
  if (typeof id !== "string" || !ID.test(id) || id === "." || id === "..") {
    throw new Error(`Unsafe slide id "${id}" cannot be used in a private evidence bundle.`);
  }
  return id;
}

export function parseCLI(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      root: { type: "string" },
      sha: { type: "string" },
      ids: { type: "string" },
      all: { type: "boolean" },
      serve: { type: "boolean" },
      url: { type: "string" },
      context: { type: "string" },
      out: { type: "string" },
      extend: { type: "boolean" },
      timeout: { type: "string", default: "60000" },
    },
  });
  if (values.help) return { help: true };
  if (positionals.length) throw new Error("Unexpected positional argument.");
  if (!SHA.test(values.sha || "")) throw new Error("--sha must be a full 40- or 64-character commit SHA.");
  if (!!values.all === (values.ids !== undefined)) throw new Error("Pass exactly one of --ids or --all.");
  if (!!values.serve === !!values.url) throw new Error("Pass exactly one of --serve or --url.");
  if (!values.context) throw new Error("--context is required.");
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new Error("--timeout must be a positive integer.");
  const ids = values.ids === undefined ? null : values.ids.split(",").map(id => id.trim());
  if (ids && (ids.some(id => !id) || new Set(ids).size !== ids.length)) throw new Error("--ids must contain unique, nonempty slide ids.");
  if (ids) ids.forEach(safeId);
  let url = null;
  if (values.url) {
    const parsed = new URL(values.url);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("--url must use http: or https:.");
    url = parsed.href;
  }
  return {
    root: resolve(values.root ?? (findLayoutRoot(process.cwd()) || process.cwd())),
    sha: values.sha.toLowerCase(),
    ids,
    all: !!values.all,
    serve: !!values.serve,
    url,
    contextFile: resolve(values.context),
    outDir: resolve(values.out ?? join(tmpdir(), "cracktro-integrated", values.sha.toLowerCase())),
    extend: !!values.extend,
    timeout,
  };
}

function validateContext(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Context must be a JSON object.");
  if (typeof value.audience !== "string" || !value.audience.trim()) throw new Error("Context needs a nonempty audience.");
  if (typeof value.previewInstructions !== "string" || !value.previewInstructions.trim()) {
    throw new Error("Context needs nonempty previewInstructions.");
  }
  if (value.policyDecisions !== undefined &&
      (!Array.isArray(value.policyDecisions) || value.policyDecisions.some(item => typeof item !== "string"))) {
    throw new Error("Context policyDecisions must be an array of strings.");
  }
  if (!Array.isArray(value.checks) || value.checks.length === 0) throw new Error("Context needs at least one required check.");
  const names = new Set();
  for (const check of value.checks) {
    if (!check || typeof check.name !== "string" || !/^[a-z0-9][a-z0-9._-]*$/i.test(check.name) || names.has(check.name)) {
      throw new Error("Every check needs a unique simple name.");
    }
    if (!Array.isArray(check.argv) || !check.argv.length || check.argv.some(arg => typeof arg !== "string" || !arg)) {
      throw new Error(`Check "${check.name}" needs a nonempty argv string array.`);
    }
    const executable = basename(check.argv[0]).toLowerCase();
    const inlineFlags = INLINE_FLAGS[executable];
    if (inlineFlags && check.argv.slice(1).some(arg => inlineFlags.has(arg.toLowerCase()))) {
      throw new Error(`Check "${check.name}" must run reviewed source files, not inline code.`);
    }
    if (check.argv.some(arg => /^(?:data|blob):/i.test(arg))) {
      throw new Error(`Check "${check.name}" cannot load code from data: or blob: URLs.`);
    }
    names.add(check.name);
  }
  return {
    audience: value.audience.trim(),
    previewInstructions: value.previewInstructions.trim(),
    policyDecisions: value.policyDecisions ?? [],
    checks: value.checks.map(({ name, argv }) => ({ name, argv })),
  };
}

async function gitState(root) {
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const status = execFileSync("git", ["status", "--porcelain=v1", "--untracked-files=all"], { cwd: root, encoding: "utf8" });
  return { head, status: status.trim() };
}

function outputInsideRoot(root, outDir) {
  const rel = relative(resolve(root), resolve(outDir));
  return rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel));
}

async function resolvedOutputPath(path) {
  const tail = [basename(path)];
  let parent = dirname(path);
  for (;;) {
    try {
      return join(await realpath(parent), ...tail);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      const name = basename(parent);
      if (!name || name === parent) throw error;
      tail.unshift(name);
      parent = dirname(parent);
    }
  }
}

async function runChecks(checks, root, outDir, timeout) {
  const checkDir = join(outDir, "checks");
  await mkdir(checkDir, { recursive: true, mode: 0o700 });
  const results = [];
  for (const check of checks) {
    const logPath = join(checkDir, `${check.name}.log`);
    await writeFile(logPath, `check: ${check.name}\n`, { mode: 0o600 });
    let result;
    let fd;
    try {
      fd = openSync(logPath, "a");
      result = spawnSync(check.argv[0], check.argv.slice(1), {
        cwd: root,
        timeout,
        shell: false,
        stdio: ["ignore", fd, fd],
      });
    } catch (error) {
      result = { status: null, signal: null, error };
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
    if (result.error) appendFileSync(logPath, `runner error: ${result.error.message}\n`);
    results.push({
      name: check.name,
      status: result.status === 0 ? "passed" : result.error?.code === "ENOENT" ? "blocked" : "failed",
      exitCode: result.status ?? null,
      signal: result.signal ?? null,
      logPath,
    });
  }
  return results;
}

const RANK_SCRIPT_PATH = "/.well-known/cracktro/rank-extract.js";
const RUNNER_SCRIPT_PATH = "/.well-known/cracktro/integrated-runner.js";
const RECEIVE_PATH = "/.well-known/cracktro/integrated-receive";

export function integratedHTML(html, pageURL, { ids, post, timeout }) {
  const origin = new URL(pageURL).origin;
  const rankScript = new URL(RANK_SCRIPT_PATH, origin).href;
  const runnerScript = new URL(RUNNER_SCRIPT_PATH, origin);
  runnerScript.searchParams.set("ids", JSON.stringify(ids));
  runnerScript.searchParams.set("post", post);
  runnerScript.searchParams.set("timeout", String(timeout));
  const tags = [rankScript, runnerScript.href]
    .map(src => `<script src="${src.replaceAll("&", "&amp;")}"></script>`)
    .join("");
  const closingBody = /<\/body\s*>/i.exec(html);
  return closingBody
    ? `${html.slice(0, closingBody.index)}${tags}${html.slice(closingBody.index)}`
    : `${html}${tags}`;
}

async function waitForRunnerResult(captureDir, timeout, count) {
  const resultPath = join(captureDir, "records.json");
  const errorPath = join(captureDir, "error.json");
  const deadline = Date.now() + timeout * Math.max(1, count) * 2 + 5_000;
  while (Date.now() < deadline) {
    if (await exists(errorPath)) {
      const { message } = JSON.parse(await readFile(errorPath, "utf8"));
      throw new Error(message || "The integrated browser runner failed.");
    }
    if (await exists(resultPath)) return JSON.parse(await readFile(resultPath, "utf8"));
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("Timed out waiting for integrated browser evidence.");
}

async function waitForCaptureResult(captureDir, timeout, count) {
  const resultPath = join(captureDir, "capture-result.json");
  const errorPath = join(captureDir, "error.json");
  const deadline = Date.now() + timeout * Math.max(1, count) + 5_000;
  while (Date.now() < deadline) {
    if (await exists(errorPath)) {
      const { message } = JSON.parse(await readFile(errorPath, "utf8"));
      throw new Error(message || "The integrated browser runner failed.");
    }
    if (await exists(resultPath)) return JSON.parse(await readFile(resultPath, "utf8"));
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("Timed out waiting for integrated browser captures.");
}

async function captureEvidence({ root, url, ids, outDir, timeout }) {
  let preview = null;
  let browser = null;
  let page = null;
  const errors = [];
  try {
    if (!url) {
      preview = await startPreview({ cwd: root, port: 0, log: () => {} });
      url = preview.url;
    }
    const chromium = await loadPlaywright(root);
    browser = await launchBrowser(chromium);
    page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
      reducedMotion: "no-preference",
      colorScheme: "light",
    });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.setDefaultTimeout(timeout);
    const captureDir = join(outDir, "captures");
    await mkdir(captureDir, { recursive: true, mode: 0o700 });
    const scriptSources = new Map([
      [RANK_SCRIPT_PATH, new URL("../story/rank-extract.js", import.meta.url)],
      [RUNNER_SCRIPT_PATH, new URL("./integrated-runner.js", import.meta.url)],
    ]);
    let injected = false;
    let targetOrigin = null;
    await page.route("**/*", async route => {
      const request = route.request();
      const requestURL = new URL(request.url());
      if (requestURL.origin === targetOrigin && request.frame() === page.mainFrame() &&
          requestURL.pathname.startsWith(`${RECEIVE_PATH}/`) && request.method() === "POST") {
        const name = fileName(`/${requestURL.pathname.slice(RECEIVE_PATH.length + 1)}`);
        if (!name) {
          await route.fulfill({ status: 400, body: "bad file name" });
          return;
        }
        const body = request.postDataBuffer()?.toString("utf8") ?? "";
        await writeFile(join(captureDir, name), decodeReceivedBody(body));
        await route.fulfill({ status: 200, body: `saved ${name}` });
        return;
      }
      const source = requestURL.origin === targetOrigin && request.frame() === page.mainFrame()
        ? scriptSources.get(requestURL.pathname)
        : null;
      if (source) {
        await route.fulfill({
          status: 200,
          contentType: "application/javascript; charset=utf-8",
          body: await readFile(source, "utf8"),
        });
        return;
      }
      if (!injected && request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        const response = await route.fetch({ maxRedirects: 0 });
        if (response.status() >= 300 && response.status() < 400) {
          await route.fulfill({ response });
          return;
        }
        const contentType = response.headers()["content-type"] || "";
        if (response.ok() && contentType.includes("text/html")) {
          const html = integratedHTML(await response.text(), request.url(), {
            ids,
            post: new URL(RECEIVE_PATH, request.url()).href,
            timeout,
          });
          targetOrigin = requestURL.origin;
          injected = true;
          await route.fulfill({ response, body: html });
          return;
        }
        await route.fulfill({ response });
        return;
      }
      await route.continue();
    });
    const response = await page.goto(rankingURL(url), { waitUntil: "domcontentloaded", timeout });
    if (response && !response.ok()) throw new Error(`Page returned HTTP ${response.status()}.`);
    const records = await waitForRunnerResult(captureDir, timeout, ids.length).catch(error => {
      if (errors.length) throw new Error(`${error.message}\nBrowser errors:\n${errors.join("\n")}`);
      throw error;
    });
    const captures = await waitForCaptureResult(captureDir, timeout, ids.length);
    if (errors.length) throw new Error(`Browser errors:\n${errors.join("\n")}`);
    const paths = Object.fromEntries(captures.saved.map(id => [id, join(captureDir, `${id}.jpg`)]));
    for (const path of Object.values(paths)) {
      await access(path);
      if ((await stat(path)).size === 0) throw new Error(`Empty capture artifact: ${path}`);
    }
    return {
      records,
      captures: paths,
      indeterminate: captures.indeterminate,
      url: url,
      browserVersion: browser.version(),
    };
  } finally {
    try {
      if (page) await page.close();
    } finally {
      try {
        if (browser) await browser.close();
      } finally {
        if (preview) await new Promise(resolveClose => preview.server.close(resolveClose));
      }
    }
  }
}

async function privateDirectory(path, { mustExist = false } = {}) {
  try {
    if ((await lstat(path)).isSymbolicLink()) throw new Error(`Bundle path cannot be a symlink: ${path}`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (mustExist) {
    const info = await stat(path);
    if (!info.isDirectory()) throw new Error(`Bundle path is not a directory: ${path}`);
  } else {
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    await mkdir(path, { mode: 0o700 });
  }
  await chmod(path, 0o700);
}

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

async function layoutFingerprint(root, layout) {
  const files = [join(layout.root, ".github/cracktro.md"), layout.slides];
  const visit = async dir => {
    for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`Cannot fingerprint symlinked layout input: ${path}`);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) files.push(path);
    }
  };
  await visit(layout.deck);
  const digest = createHash("sha256");
  for (const path of [...new Set(files)].sort()) {
    digest.update(relative(root, path));
    digest.update(Buffer.from([0]));
    await new Promise((resolveRead, rejectRead) => {
      const stream = createReadStream(path);
      stream.on("data", chunk => digest.update(chunk));
      stream.once("error", rejectRead);
      stream.once("end", resolveRead);
    });
    digest.update(Buffer.from([0xff]));
  }
  return digest.digest("hex");
}

function inputsMatch(a, b) {
  return a.sha === b.sha &&
    a.root === b.root &&
    a.layoutHash === b.layoutHash &&
    a.contextHash === b.contextHash &&
    a.previewMode === b.previewMode &&
    a.previewUrl === b.previewUrl &&
    JSON.stringify(a.settings) === JSON.stringify(b.settings);
}

export async function runIntegratedVerification(options, deps = {}) {
  const {
    root,
    sha,
    ids: requestedIds = null,
    all = false,
    serve = false,
    url = null,
    contextFile,
    outDir = join(tmpdir(), "cracktro-integrated", sha),
    extend = false,
    timeout = 60000,
  } = options;
  const fs = deps.fs ?? { readFile, writeFile, mkdir, chmod, stat, access };
  const state = deps.gitState ?? gitState;
  const manifest = {
    schemaVersion: 1,
    requestedSha: sha,
    status: "blocked",
    browser: { status: "blocked" },
    checks: [],
    coverage: { requested: [], extracted: [], captured: [] },
    artifacts: {},
    firstFailure: null,
  };
  let bundleCreated = false;
  let extensionAccepted = false;
  let preflightPassed = false;
  let context;
  let contextRaw;
  let contextHash;
  let layout;
  let slides;
  let priorManifest = null;
  const runLog = [];
  const addFailure = (message, kind = "blocked", logPath = null) => {
    runLog.push(message);
    if (!manifest.firstFailure) {
      const path = logPath ?? ((bundleCreated || extensionAccepted) ? join(outDir, "run.log") : null);
      manifest.firstFailure = { kind, message, ...(path ? { logPath: path } : {}) };
    }
    if (kind === "failed") manifest.status = "failed";
    else if (manifest.status !== "failed") manifest.status = "blocked";
  };
  try {
    if (!SHA.test(sha || "")) throw new Error("Expected a full 40- or 64-character commit SHA.");
    if (outputInsideRoot(root, outDir)) throw new Error("Evidence bundle must be outside the repository worktree.");
    if (outputInsideRoot(await realpath(root), await resolvedOutputPath(outDir))) {
      throw new Error("Evidence bundle must resolve outside the repository worktree.");
    }
    contextRaw = await fs.readFile(contextFile, "utf8");
    context = validateContext(JSON.parse(contextRaw));
    contextHash = hash(contextRaw);
    manifest.checks = context.checks.map(({ name }) => ({ name, status: "blocked", exitCode: null, logPath: null }));
    const initial = await state(root);
    if (initial.head.toLowerCase() !== sha.toLowerCase()) {
      throw new Error(`HEAD does not match requested revision: expected ${sha}, got ${initial.head}.`);
    }
    if (initial.status) throw new Error("Repository worktree is not clean; verification inputs may be dirty.");
    preflightPassed = true;
    layout = (deps.loadLayout ?? loadLayout)(root);
    slides = (deps.loadSlides ?? loadSlides)(layout.slides);
    const byId = new Map(slides.map(slide => [slide.id, slide]));
    let ids = all
      ? slides.filter(slide => !slide.frozen).map(slide => slide.id)
      : requestedIds;
    if (!Array.isArray(ids) || !ids.length) throw new Error("At least one changed slide ID is required.");
    ids.forEach(safeId);
    const unknown = ids.filter(id => !byId.has(id));
    if (unknown.length) throw new Error(`Unknown slide ID(s): ${unknown.join(", ")}.`);
    manifest.coverage.requested = [...ids];

    const settings = { viewport: [1280, 720], deviceScaleFactor: 1, colorScheme: "light", motion: "full", capture: "rank-final-jpeg" };
    const currentInputs = {
      sha,
      root: resolve(root),
      layoutHash: await layoutFingerprint(root, layout),
      contextHash,
      previewMode: serve ? "serve" : "url",
      previewUrl: serve ? null : url,
      settings,
    };
    const inputsFile = join(outDir, "manifest.json");
    if (extend) {
      if (!(await exists(outDir)) || !(await exists(inputsFile))) throw new Error("--extend needs an existing bundle with a manifest.");
      await privateDirectory(outDir, { mustExist: true });
      priorManifest = JSON.parse(await fs.readFile(inputsFile, "utf8"));
      if (priorManifest.status !== "complete" || !Array.isArray(priorManifest.checks) ||
          priorManifest.checks.some(check => check.status !== "passed")) {
        throw new Error("Only a complete passing bundle can be extended.");
      }
      if (!inputsMatch(priorManifest.inputs, currentInputs)) {
        throw new Error("Bundle inputs or render settings differ; refusing to extend this revision.");
      }
      const covered = new Set(priorManifest.coverage?.extracted ?? []);
      const existing = JSON.parse(await fs.readFile(join(outDir, "extract.json"), "utf8"));
      const oldExtractErrors = extractErrors(existing);
      if (oldExtractErrors.length) throw new Error(`Existing extract is incomplete: ${oldExtractErrors.join("; ")}.`);
      for (const id of priorManifest.coverage.extracted) {
        if (!existing.some(record => record.id === id)) throw new Error(`Existing extract is incomplete for "${id}".`);
        if (!priorManifest.artifacts?.captures?.[id]) throw new Error(`Existing capture is missing for "${id}".`);
      }
      for (const [id, path] of Object.entries(priorManifest.artifacts?.captures ?? {})) {
        await fs.access(path);
        if ((await fs.stat(path)).size === 0) throw new Error(`Existing capture is empty for "${id}".`);
      }
      ids = ids.filter(id => !covered.has(id));
      if (!ids.length) throw new Error("Requested slides are already covered; no extension is needed.");
      extensionAccepted = true;
      manifest.coverage.extracted = [...priorManifest.coverage.extracted];
      manifest.coverage.captured = [...priorManifest.coverage.captured];
      manifest.artifacts = { ...priorManifest.artifacts, captures: { ...(priorManifest.artifacts.captures ?? {}) } };
    } else {
      if (await exists(outDir)) throw new Error(`Bundle already exists: ${outDir}; pass --extend only to add uncovered slides.`);
      await privateDirectory(outDir);
      bundleCreated = true;
    }
    manifest.inputs = currentInputs;
    manifest.audience = context.audience;
    manifest.previewInstructions = context.previewInstructions;
    manifest.policyDecisions = context.policyDecisions;

    const checkRunner = deps.runChecks ?? runChecks;
    const checkResults = await checkRunner(context.checks, root, outDir, timeout);
    manifest.checks = checkResults;
    for (const check of checkResults) {
      if (check.status !== "passed") {
        addFailure(
          `Required check "${check.name}" ${check.status} with exit code ${check.exitCode ?? "unavailable"}.`,
          check.status === "failed" ? "failed" : "blocked",
          check.logPath,
        );
      }
    }

    const capture = deps.captureEvidence ?? captureEvidence;
    const evidence = await capture({ root, url, ids, outDir, timeout });
    manifest.browser = { status: "passed", mode: "full-motion" };
    manifest.rendering = { ...currentInputs.settings, browserVersion: evidence.browserVersion };
    const records = evidence.records;
    const priorRecords = extend ? JSON.parse(await fs.readFile(join(outDir, "extract.json"), "utf8")) : [];
    const allRecords = [...priorRecords.filter(record => !records.some(item => item.id === record.id)), ...records];
    const partialExtractPath = join(outDir, "extract.partial.json");
    await fs.writeFile(partialExtractPath, `${JSON.stringify(allRecords, null, 2)}\n`, { mode: 0o600 });
    manifest.artifacts.extractAttempt = partialExtractPath;
    manifest.artifacts.captureAttempts = { ...manifest.artifacts.captureAttempts, ...(evidence.captures ?? {}) };
    if (extend && priorManifest.rendering?.browserVersion !== evidence.browserVersion) {
      throw new Error("Browser version differs from the existing bundle; refusing to extend it.");
    }
    const recordErrors = extractErrors(records);
    if (recordErrors.length) throw new Error(recordErrors.join("; "));
    const extractedIds = records.map(record => record.id);
    const missingIds = ids.filter(id => !extractedIds.includes(id));
    if (missingIds.length) throw new Error(`Incomplete extraction; missing slide IDs: ${missingIds.join(", ")}.`);
    const indeterminate = evidence.indeterminate ?? [];
    if (indeterminate.length) throw new Error(`Incomplete captures; final frame is indeterminate for: ${indeterminate.join(", ")}.`);
    const missingCapture = ids.filter(id => !evidence.captures?.[id]);
    if (missingCapture.length) throw new Error(`Incomplete captures; missing artifacts for: ${missingCapture.join(", ")}.`);
    manifest.coverage.extracted = [...new Set([...manifest.coverage.extracted, ...extractedIds])];
    manifest.coverage.captured = [...new Set([...manifest.coverage.captured, ...ids])];
    manifest.artifacts.captures = { ...manifest.artifacts.captures, ...evidence.captures };
    manifest.previewUrl = evidence.url ?? url;
    await fs.writeFile(join(outDir, "extract.json"), `${JSON.stringify(allRecords, null, 2)}\n`, { mode: 0o600 });

    const deck = deckSource(layout.deck);
    const assets = (deps.checkImages ?? checkImages)(layout.deck)?.assets ?? [];
    const { records: rankedRecords, missing } = (deps.signals ?? signals)(allRecords, slides, deck, {
      fresh: true,
      ids: manifest.coverage.extracted,
      assets,
    });
    if (missing.length) throw new Error(`Rank inputs are incomplete; missing slide IDs: ${missing.join(", ")}.`);
    const pulse = (deps.liveness ?? liveness)(rankedRecords, slides);
    const allRankable = slides.filter(slide => !slide.frozen).every(slide => manifest.coverage.extracted.includes(slide.id));
    manifest.liveness = {
      status: allRankable ? (pulse.pass ? "passed" : "failed") : "incomplete",
      ...pulse,
    };
    if (allRankable && !pulse.pass) addFailure("Full-deck liveness did not pass.", "failed");
    const reviewerInputs = rankedRecords
      .filter(record => manifest.coverage.extracted.includes(record.id))
      .map(record => ({
        id: record.id,
        heading: record.heading,
        band: record.band,
        kind: record.kind,
        flags: record.flags,
        steps: record.steps,
        animated: record.animated,
        stepMotion: record.stepMotion,
        simulation: record.simulation,
        words: record.words,
        marks: record.marks,
        numbers: record.numbers,
        summary: record.summary,
        captions: record.captions,
        visualization: record.visualization,
        text: record.text,
        final: record.final,
        rendered: manifest.artifacts.captures[record.id],
      }));
    await fs.writeFile(join(outDir, "reviewer-input.json"), `${JSON.stringify({
      revision: sha,
      audience: context.audience,
      policyDecisions: context.policyDecisions,
      records: reviewerInputs,
    }, null, 2)}\n`, { mode: 0o600 });
    manifest.artifacts.extract = join(outDir, "extract.json");
    manifest.artifacts.reviewerInputs = join(outDir, "reviewer-input.json");
    manifest.artifacts.logs = Object.fromEntries(checkResults.map(check => [check.name, check.logPath]));
    const reviewerRoundTrip = JSON.parse(await fs.readFile(manifest.artifacts.reviewerInputs, "utf8"));
    if (reviewerRoundTrip.records.length !== manifest.coverage.extracted.length) {
      throw new Error("Reviewer input is incomplete.");
    }
    for (const path of [
      manifest.artifacts.extract,
      manifest.artifacts.reviewerInputs,
      ...Object.values(manifest.artifacts.captures),
      ...checkResults.map(check => check.logPath),
    ]) {
      await fs.access(path);
      if ((await fs.stat(path)).size === 0) throw new Error(`Evidence artifact is empty: ${path}`);
    }

  } catch (error) {
    addFailure(error.message);
  }
  if (preflightPassed) {
    try {
      const final = await state(root);
      if (final.head.toLowerCase() !== sha.toLowerCase()) {
        addFailure(`HEAD changed during verification: expected ${sha}, got ${final.head}.`);
      }
      if (final.status) addFailure("Repository worktree became dirty during verification.");
      const contextAfter = await fs.readFile(contextFile, "utf8");
      if (context && hash(contextAfter) !== contextHash) addFailure("Verification context changed during the run.");
      if (layout && await layoutFingerprint(root, layout) !== manifest.inputs?.layoutHash) {
        addFailure("Layout, slide, or deck inputs changed during verification.");
      }
    } catch (error) {
      addFailure(`Could not verify revision-bound inputs after the run: ${error.message}`);
    }
  }
  if (!manifest.firstFailure) manifest.status = "complete";
  if (bundleCreated || extensionAccepted) {
    try {
      manifest.artifacts.runLog = join(outDir, "run.log");
      await fs.writeFile(manifest.artifacts.runLog, `${runLog.join("\n")}\n`, { mode: 0o600 });
      await fs.writeFile(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
    } catch (error) {
      manifest.status = "blocked";
      if (!manifest.firstFailure) manifest.firstFailure = { kind: "blocked", message: `Could not persist manifest: ${error.message}` };
    }
  }
  if (!preflightPassed && manifest.status === "complete") manifest.status = "blocked";
  return manifest;
}

async function main(argv) {
  const options = parseCLI(argv);
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  const report = await runIntegratedVerification(options);
  console.log(JSON.stringify(report, null, 2));
  return report.status === "complete" ? 0 : 1;
}

if (isMain(import.meta.url)) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }).catch(error => {
    console.error(`cracktro integrated: ${error.message}`);
    process.exitCode = 1;
  });
}
