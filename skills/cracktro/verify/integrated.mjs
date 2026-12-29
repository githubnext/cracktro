#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, closeSync, createReadStream, openSync } from "node:fs";
import {
  access,
  chmod,
  cp,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { deckSource, findLayoutRoot, findWorkspace, LAYOUT, loadLayout, WORKSPACE } from "../build/layout.js";
import { loadSlides, slideSourceFiles } from "../build/slides.js";
import { registryFiles } from "../build/bibliography.js";
import { checkImages } from "../build/images.js";
import { activity, extractErrors, liveness, rankingURL, signals } from "../story/rank.mjs";
import { captureRank, rankBrowser } from "../story/rank-browser.mjs";
import { validatePass } from "../metaphors/catalog.mjs";
import { decode as decodeReceivedBody, fileName } from "../story/receive.mjs";
import { startPreview } from "../serve.mjs";
import { ENGINE, engineSource } from "../scaffold.mjs";
import { workspace } from "../workspace.mjs";
import { memberInputs } from "../workspace/build.mjs";
import { discover, files as workspaceFiles, slash } from "../workspace/discover.mjs";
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
export const HELP = `Usage: node <skill-dir>/verify/integrated.mjs --sha <full-commit-sha> (--ids a,b | --all) --serve --context <json-file> [options]

Run revision-bound, read-only integrated verification and package Story Rank
evidence in a private directory. The context JSON supplies audience,
previewInstructions, policyDecisions, and required deterministic checks:

  {
    "audience": "The intended audience",
    "previewInstructions": "Host-specific preview notes",
    "policyDecisions": ["Relevant decisions"],
    "requiredActivity": { "trace": "animation", "queue": "simulation" },
    "checks": [
      { "name": "consumer-ci", "argv": ["node", "checks/ci.mjs"] }
    ]
  }

Optional requiredActivity maps slide IDs to Rank animation or runtime simulation
requirements, checked as each slide is extracted (including partial runs).
Checks run sequentially from the layout root without a shell. Use only
trusted check programs. Output goes to the private bundle, never the worktree.

  --root <dir>       Standalone layout or workspace member (default: nearest layout root)
  --sha <sha>        Full 40- or 64-character commit SHA
  --ids <ids>        Comma-separated changed slide IDs
  --all              Extract and capture every non-frozen slide
  --serve            Start an ephemeral local layout preview
  --browser <driver> playwright (local default), playwright-cli, chrome or mcp (GitHub sandbox default)
  --url <url>        Unsupported for revision-bound verification; use --serve
  --context <file>   JSON reviewer context and required check commands
  --metaphors <file> Validated metaphor pass for deck liveness
  --out <directory>  Private bundle directory (default: OS temp/cracktro-integrated/<sha>)
  --extend            Add uncovered IDs to a complete same-revision bundle
  --timeout <ms>     Browser/check timeout (default: 60000)
  --help             Show this help

Existing --url previews are blocked because their served revision and inputs
cannot be proven from this checkout; use --serve for revision-bound evidence.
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
      browser: { type: "string" },
      url: { type: "string" },
      context: { type: "string" },
      metaphors: { type: "string" },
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
    driver: rankBrowser(values.browser),
    url,
    contextFile: resolve(values.context),
    metaphorsFile: values.metaphors ? resolve(values.metaphors) : null,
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
  const { requiredActivity = {} } = value;
  if (!requiredActivity || typeof requiredActivity !== "object" || Array.isArray(requiredActivity) ||
      Object.values(requiredActivity).some(kind => kind !== "animation" && kind !== "simulation")) {
    throw new Error('Context requiredActivity must map slide IDs to "animation" or "simulation".');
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
    const executable = basename(check.argv[0]).toLowerCase().replace(/\.(?:exe|cmd|bat)$/i, "");
    const inlineFlags = INLINE_FLAGS[executable];
    const args = check.argv.slice(1).map(arg => arg.toLowerCase());
    const inlineOption = inlineFlags && args.some(arg => [...inlineFlags].some(flag =>
      arg === flag || arg.startsWith(`${flag}=`) ||
      (flag.startsWith("-") && !flag.startsWith("--") && arg.startsWith(flag) && arg.length > flag.length)));
    const shellInline = ["bash", "sh", "zsh", "dash", "fish"].includes(executable) &&
      args.some(arg => /^-[a-z]*c[a-z]*$/.test(arg) || /^--command(?:=|$)/.test(arg));
    const cmdInline = executable === "cmd" && args.some(arg => /^\/[ck].+/i.test(arg));
    if (inlineOption || shellInline || cmdInline) {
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
    requiredActivity: new Map(Object.entries(requiredActivity)),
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

export function acceptReceiverWrite(pathname, ids, received) {
  const name = fileName(pathname);
  const allowed = new Set([
    "records.json",
    "capture-result.json",
    "error.json",
    ...ids.map(id => `${id}.jpg`),
  ]);
  if (!name || !allowed.has(name) || received.has("error.json") || received.has("capture-result.json")) {
    return null;
  }
  if (name === "records.json" && received.size !== 0) return null;
  if (name === "capture-result.json" && !received.has("records.json")) return null;
  if (name.endsWith(".jpg") && !received.has("records.json")) return null;
  if (received.has(name)) return null;
  received.add(name);
  return name;
}

export function integratedHTML(html, pageURL, { ids, post, timeout }) {
  const origin = new URL(pageURL).origin;
  const rankScript = new URL(RANK_SCRIPT_PATH, origin).href;
  const runnerScript = new URL(RUNNER_SCRIPT_PATH, origin);
  runnerScript.searchParams.set("ids", JSON.stringify(ids));
  runnerScript.searchParams.set("post", post);
  runnerScript.searchParams.set("timeout", String(timeout));
  const tags = [rankScript, runnerScript.href]
    .map(src => `<script type="module" src="${src.replaceAll("&", "&amp;")}"></script>`)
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

async function writeAtomically(path, contents) {
  const temporaryPath = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, contents, { flag: "wx", mode: 0o600 });
    await rename(temporaryPath, path);
  } finally {
    await rm(temporaryPath, { force: true }).catch(() => {});
  }
}

async function captureEvidence({ root, url, ids, outDir, timeout, driver, notify }) {
  let preview = null;
  let browser = null;
  let page = null;
  const errors = [];
  try {
    if (!url) {
      const host = findWorkspace(root);
      preview = host
        ? await workspace(["preview", relative(host, root) || ".", "--root", host, "--port", "0"], undefined, { freshPreview: true })
        : await startPreview({ cwd: root, port: 0, log: () => {} });
      url = preview.url;
    }
    const captureDir = join(outDir, "capture-attempts", randomUUID());
    if (driver !== "playwright") {
      const evidence = await captureRank(driver, { url, ids, out: captureDir, timeout }, notify);
      if (!/^\d+\.\d+\.\d+\.\d+$/.test(evidence.browserVersion ?? ""))
        throw new Error("Rank requires the full Chromium browser build for revision-bound evidence.");
      return evidence;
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
    await mkdir(captureDir, { recursive: true, mode: 0o700 });
    const scriptSources = new Map([
      [RANK_SCRIPT_PATH, new URL("../story/rank-extract.js", import.meta.url)],
      [RUNNER_SCRIPT_PATH, new URL("./integrated-runner.js", import.meta.url)],
    ]);
    let injected = false;
    let targetOrigin = null;
    const received = new Set();
    await page.route("**/*", async route => {
      const request = route.request();
      const requestURL = new URL(request.url());
      if (requestURL.origin === targetOrigin && request.frame() === page.mainFrame() &&
          requestURL.pathname.startsWith(`${RECEIVE_PATH}/`) && request.method() === "POST") {
        const name = acceptReceiverWrite(
          `/${requestURL.pathname.slice(RECEIVE_PATH.length + 1)}`,
          ids,
          received,
        );
        if (!name) {
          await route.fulfill({ status: 400, body: "bad file name" });
          return;
        }
        const body = request.postDataBuffer()?.toString("utf8") ?? "";
        await writeAtomically(join(captureDir, name), decodeReceivedBody(body));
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

async function layoutInputs(layout) {
  const host = findWorkspace(layout.root);
  if (host) {
    const config = join(host, WORKSPACE);
    const { shared, talks } = discover(host, JSON.parse(await readFile(config, "utf8")));
    const member = talks.find(talk => talk.root === layout.root);
    if (!member) throw new Error(`Unknown workspace member: ${layout.root}`);
    if (member.layout.starter === "tutorial") {
      throw new Error("Cannot verify a starter: tutorial workspace member: preview generates fresh slides and deck sources outside the checkout.");
    }
    return [config, ...memberInputs(member), ...workspaceFiles(shared)];
  }
  const files = [
    join(layout.root, LAYOUT),
    ...slideSourceFiles(layout.slides),
    ...registryFiles(layout.slides),
  ];
  const excluded = new Set([
    ".github", ".agents", ".copilot", ".vscode", "node_modules",
    ".cracktro-work", ".cracktro", "coverage", "dist", "build", "out", ".cache", ".vite", ".next",
  ]);
  const visit = async dir => {
    for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name === ".git" ||
          ((entry.isDirectory() || entry.isSymbolicLink()) && excluded.has(entry.name))) continue;
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`Cannot fingerprint symlinked layout input: ${path}`);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) files.push(path);
    }
  };
  await visit(layout.deck);
  return files;
}

async function layoutFingerprint(root, layout, { sha, gitRoot, verifyRevisionInput }) {
  const resolvedGitRoot = await realpath(gitRoot);
  const files = await layoutInputs(layout);
  const digest = createHash("sha256");
  for (const path of [...new Set(files)].sort()) {
    const repoPath = relative(resolvedGitRoot, await realpath(path)).split(sep).join("/");
    await verifyRevisionInput(path, { sha, gitRoot, repoPath });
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

async function verificationSourcesFingerprint(fs, root) {
  const sources = [
    ["entrypoint", new URL("../is-main.mjs", import.meta.url)],
    ["verifier", new URL("./integrated.mjs", import.meta.url)],
    ["runner", new URL("./integrated-runner.js", import.meta.url)],
    ["rank-browser", new URL("../story/rank-browser.mjs", import.meta.url)],
    ["rank-input", new URL("../story/rank-input.mjs", import.meta.url)],
    ["rank-bridge", new URL("../story/mcp-rank.mjs", import.meta.url)],
    ["rank-bridge-runner", new URL("../story/mcp-rank-runner.js", import.meta.url)],
    ["rank-errors", new URL("../story/rank-errors.js", import.meta.url)],
    ["step-hooks", new URL("./step-hooks.js", import.meta.url)],
    ["chrome-driver", new URL("../perf/perf.mjs", import.meta.url)],
    ["extractor", new URL("../story/rank-extract.js", import.meta.url)],
    ["browser-driver", new URL("./shoot.mjs", import.meta.url)],
    ["debug", new URL("../debug.mjs", import.meta.url)],
    ["layout-loader", new URL("../build/layout.js", import.meta.url)],
    ["metadata-serializer", new URL("../build/data.js", import.meta.url)],
    ["deck-metadata", new URL("../build/deck.js", import.meta.url)],
    ["placement", new URL("../build/placement.js", import.meta.url)],
    ["slide-loader", new URL("../build/slides.js", import.meta.url)],
    ["reference-registry", new URL("../build/bibliography.js", import.meta.url)],
    ["bibtex", new URL("../build/bibtex.js", import.meta.url)],
    ["staleness", new URL("../build/staleness.js", import.meta.url)],
    ["rank-model", new URL("../build/rank.js", import.meta.url)],
    ["visualization", new URL("../build/visualization.js", import.meta.url)],
    ["image-validator", new URL("../build/images.js", import.meta.url)],
    ["ontology", new URL("../build/ontology.js", import.meta.url)],
    ["rank", new URL("../story/rank.mjs", import.meta.url)],
    ["rank-profile", new URL("../story/profile.mjs", import.meta.url)],
    ["rank-timeline", new URL("../story/timeline.mjs", import.meta.url)],
    ["rank-image-quality", new URL("../story/image-quality.mjs", import.meta.url)],
    ["metaphor-validator", new URL("../metaphors/catalog.mjs", import.meta.url)],
    ["receiver", new URL("../story/receive.mjs", import.meta.url)],
    ["preview-server", new URL("../serve.mjs", import.meta.url)],
  ];
  if (findWorkspace(root)) {
    const skill = join(import.meta.dirname, "..");
    sources.push(
      ["workspace", new URL("../workspace.mjs", import.meta.url)],
      ["workspace-build", new URL("../workspace/build.mjs", import.meta.url)],
      ["workspace-discovery", new URL("../workspace/discover.mjs", import.meta.url)],
      ["scaffold", new URL("../scaffold.mjs", import.meta.url)],
      ["compiler", new URL("../build/index.js", import.meta.url)],
      ...workspaceFiles(join(skill, "starter")).map(path => [slash(relative(skill, path)), path]),
      ...ENGINE.map(name => [`runtime/${name}`, engineSource(name)]),
    );
  }
  const digest = createHash("sha256");
  for (const [name, path] of sources) {
    digest.update(name);
    digest.update(Buffer.from([0]));
    digest.update(await fs.readFile(path));
    digest.update(Buffer.from([0xff]));
  }
  return digest.digest("hex");
}

function sortRecords(records, slides) {
  const order = new Map(slides.map((slide, index) => [slide.id, index]));
  return [...records].sort((a, b) =>
    (order.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.id) ?? Number.MAX_SAFE_INTEGER));
}

function artifactDigests(extractBytes, captures) {
  return {
    extract: hash(extractBytes),
    captures: Object.fromEntries(Object.entries(captures).map(([id, bytes]) => [id, hash(bytes)])),
  };
}

function rewritePaths(value, from, to) {
  if (typeof value === "string") {
    return value === from || value.startsWith(`${from}${sep}`)
      ? `${to}${value.slice(from.length)}`
      : value;
  }
  if (Array.isArray(value)) return value.map(item => rewritePaths(item, from, to));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rewritePaths(item, from, to)]));
  }
  return value;
}

function inputsMatch(a, b) {
  return a.sha === b.sha &&
    a.root === b.root &&
    a.layoutHash === b.layoutHash &&
    a.contextHash === b.contextHash &&
    a.metaphorsHash === b.metaphorsHash &&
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
    metaphorsFile = null,
    outDir = join(tmpdir(), "cracktro-integrated", sha),
    extend = false,
    driver = rankBrowser(),
    timeout = 60000,
  } = options;
  const fs = deps.fs ?? { readFile, writeFile, mkdir, chmod, stat, access };
  const state = deps.gitState ?? gitState;
  const verifyRevisionInput = deps.verifyRevisionInput ?? ((_path, { sha, gitRoot, repoPath }) => {
    if (repoPath === ".." || repoPath.startsWith("../") || repoPath.startsWith("/")) {
      throw new Error(`Render input is outside the revision-bound checkout: ${_path}`);
    }
    try {
      execFileSync("git", ["cat-file", "-e", `${sha}:${repoPath}`], {
        cwd: gitRoot,
        stdio: "ignore",
      });
    } catch {
      throw new Error(`Render input is not present in the requested revision: ${_path}`);
    }
  });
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
  let metaphors = null;
  let metaphorsHash = null;
  let sourcesHash = null;
  let checkoutRoot = null;
  let workingDir = outDir;
  let extensionStage = null;
  let sawBlockedFailure = false;
  let sawFailedCheck = false;
  const runLog = [];
  const addFailure = (message, kind = "blocked", logPath = null) => {
    runLog.push(message);
    if (!manifest.firstFailure) {
      const path = logPath ?? ((bundleCreated || extensionAccepted) ? join(workingDir, "run.log") : null);
      const limit = 1000;
      manifest.firstFailure = {
        kind,
        message: message.length > limit ? `${message.slice(0, limit - 3)}...` : message,
        ...(path ? { logPath: path } : {}),
      };
    }
    if (kind === "blocked") sawBlockedFailure = true;
    else sawFailedCheck = true;
    manifest.status = sawBlockedFailure ? "blocked" : sawFailedCheck ? "failed" : "blocked";
  };
  try {
    if (!SHA.test(sha || "")) throw new Error("Expected a full 40- or 64-character commit SHA.");
    checkoutRoot = deps.gitRoot
      ? resolve(await deps.gitRoot(root))
      : deps.gitState
        ? resolve(root)
        : resolve(execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8" }).trim());
    if (outputInsideRoot(checkoutRoot, outDir)) throw new Error("Evidence bundle must be outside the repository worktree.");
    if (outputInsideRoot(await realpath(checkoutRoot), await resolvedOutputPath(outDir))) {
      throw new Error("Evidence bundle must resolve outside the repository worktree.");
    }
    contextRaw = await fs.readFile(contextFile, "utf8");
    context = validateContext(JSON.parse(contextRaw));
    contextHash = hash(contextRaw);
    if (metaphorsFile) {
      const rawMetaphors = await fs.readFile(metaphorsFile, "utf8");
      metaphors = JSON.parse(rawMetaphors);
      metaphorsHash = hash(rawMetaphors);
      const metaphorErrors = validatePass(metaphors);
      if (metaphorErrors.length) throw new Error(`Invalid metaphor pass: ${metaphorErrors.join("; ")}.`);
    }
    manifest.checks = context.checks.map(({ name }) => ({ name, status: "blocked", exitCode: null, logPath: null }));
    const initial = await state(root);
    if (initial.head.toLowerCase() !== sha.toLowerCase()) {
      throw new Error(`HEAD does not match requested revision: expected ${sha}, got ${initial.head}.`);
    }
    if (initial.status) throw new Error("Repository worktree is not clean; verification inputs may be dirty.");
    layout = (deps.loadLayout ?? loadLayout)(root);
    const layoutHash = await layoutFingerprint(root, layout, {
      sha,
      gitRoot: checkoutRoot,
      verifyRevisionInput,
    });
    preflightPassed = true;
    slides = (deps.loadSlides ?? loadSlides)(layout.slides);
    const byId = new Map(slides.map(slide => [slide.id, slide]));
    for (const id of context.requiredActivity.keys()) {
      if (!byId.has(id) || byId.get(id).frozen) throw new Error(`Context requiredActivity names unknown or frozen slide "${id}".`);
    }
    let ids = all
      ? slides.filter(slide => !slide.frozen).map(slide => slide.id)
      : requestedIds;
    if (!Array.isArray(ids) || !ids.length) throw new Error("At least one changed slide ID is required.");
    ids.forEach(safeId);
    const unknown = ids.filter(id => !byId.has(id));
    if (unknown.length) throw new Error(`Unknown slide ID(s): ${unknown.join(", ")}.`);
    manifest.coverage.requested = [...ids];

    sourcesHash = await (deps.verificationSourcesFingerprint ?? verificationSourcesFingerprint)(fs, root);
    const settings = {
      driver: rankBrowser(driver),
      viewport: [1280, 720],
      deviceScaleFactor: 1,
      colorScheme: "light",
      motion: "full",
      capture: "rank-final-jpeg",
      chromeArgs: (process.env.CRACKTRO_SHOOT_CHROME_ARGS || "").split(/\s+/).filter(Boolean),
      chromePath: process.env.CHROME_PATH || null,
      verificationSourcesHash: sourcesHash,
    };
    const currentInputs = {
      sha,
      root: resolve(root),
      layoutHash,
      contextHash,
      metaphorsHash,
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
      if (url) throw new Error("Existing --url previews cannot be verified against checkout content; use --serve.");
      const covered = new Set(priorManifest.coverage?.extracted ?? []);
      const extractBytes = await fs.readFile(join(outDir, "extract.json"));
      if (!priorManifest.artifactDigests?.extract ||
          hash(extractBytes) !== priorManifest.artifactDigests.extract) {
        throw new Error("Existing extract artifact is unreadable or has changed.");
      }
      const existing = JSON.parse(extractBytes.toString("utf8"));
      const oldExtractErrors = extractErrors(existing, slides);
      if (oldExtractErrors.length) throw new Error(`Existing extract is incomplete: ${oldExtractErrors.join("; ")}.`);
      for (const id of priorManifest.coverage.extracted) {
        if (!existing.some(record => record.id === id)) throw new Error(`Existing extract is incomplete for "${id}".`);
        if (existing.find(record => record.id === id)?.final === "indeterminate") {
          throw new Error(`Existing extract is indeterminate for "${id}".`);
        }
        if (!priorManifest.artifacts?.captures?.[id]) throw new Error(`Existing capture is missing for "${id}".`);
      }
      for (const [id, path] of Object.entries(priorManifest.artifacts?.captures ?? {})) {
        const captureBytes = await fs.readFile(path);
        if (!captureBytes.length || !priorManifest.artifactDigests?.captures?.[id] ||
            hash(captureBytes) !== priorManifest.artifactDigests.captures[id]) {
          throw new Error(`Existing capture is unreadable or has changed for "${id}".`);
        }
      }
      ids = ids.filter(id => !covered.has(id));
      if (!ids.length) throw new Error("Requested slides are already covered; no extension is needed.");
      extensionStage = `${outDir}.extension-${randomUUID()}`;
      await cp(outDir, extensionStage, { recursive: true, errorOnExist: true });
      await privateDirectory(extensionStage, { mustExist: true });
      await rm(join(extensionStage, "manifest.json"), { force: true });
      workingDir = extensionStage;
      extensionAccepted = true;
      manifest.coverage.extracted = [...priorManifest.coverage.extracted];
      manifest.coverage.captured = [...priorManifest.coverage.captured];
      manifest.artifacts = { ...priorManifest.artifacts, captures: { ...(priorManifest.artifacts.captures ?? {}) } };
    } else {
      if (url) throw new Error("Existing --url previews cannot be verified against checkout content; use --serve.");
      if (await exists(outDir)) throw new Error(`Bundle already exists: ${outDir}; pass --extend only to add uncovered slides.`);
      await privateDirectory(outDir);
      bundleCreated = true;
    }
    manifest.inputs = currentInputs;
    manifest.audience = context.audience;
    manifest.previewInstructions = context.previewInstructions;
    manifest.policyDecisions = context.policyDecisions;

    const checkRunner = deps.runChecks ?? runChecks;
    const checkResults = await checkRunner(context.checks, root, workingDir, timeout);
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
    const scope = driver === "playwright" ? ids : slides.filter(slide => ids.includes(slide.id)).map(slide => slide.id);
    const evidence = await capture({ root, url, ids: scope, outDir: workingDir, timeout, driver, notify: deps.notify });
    manifest.browser = { status: "passed", mode: "full-motion" };
    manifest.rendering = { ...currentInputs.settings, browserVersion: evidence.browserVersion };
    const records = evidence.records;
    const priorRecords = extend ? JSON.parse(await fs.readFile(join(outDir, "extract.json"), "utf8")) : [];
    const allRecords = sortRecords(
      [...priorRecords.filter(record => !records.some(item => item.id === record.id)), ...records],
      slides,
    );
    const partialExtractPath = join(workingDir, "extract.partial.json");
    await fs.writeFile(partialExtractPath, `${JSON.stringify(allRecords, null, 2)}\n`, { mode: 0o600 });
    manifest.artifacts.extractAttempt = partialExtractPath;
    manifest.artifacts.captureAttempts = { ...manifest.artifacts.captureAttempts, ...(evidence.captures ?? {}) };
    if (extend && priorManifest.rendering?.browserVersion !== evidence.browserVersion) {
      throw new Error("Browser version differs from the existing bundle; refusing to extend it.");
    }
    const recordErrors = extractErrors(records, slides);
    if (recordErrors.length) throw new Error(recordErrors.join("; "));
    const indeterminateRecords = records.filter(record => record.final === "indeterminate").map(record => record.id);
    if (indeterminateRecords.length) {
      throw new Error(`Indeterminate extraction frame for: ${indeterminateRecords.join(", ")}.`);
    }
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
    await fs.writeFile(join(workingDir, "extract.json"), `${JSON.stringify(allRecords, null, 2)}\n`, { mode: 0o600 });

    const deck = deckSource(layout.deck);
    const assets = (deps.checkImages ?? checkImages)(layout.deck)?.assets ?? [];
    const { records: rankedRecords, missing } = (deps.signals ?? signals)(allRecords, slides, deck, {
      fresh: true,
      ids: manifest.coverage.extracted,
      assets,
    });
    if (missing.length) throw new Error(`Rank inputs are incomplete; missing slide IDs: ${missing.join(", ")}.`);
    for (const record of rankedRecords) {
      const listed = assets.filter(asset => asset.slides.includes(record.id)).map(asset => asset.id);
      const rendered = record.images ?? [];
      if (listed.length !== rendered.length || listed.some(id => !rendered.includes(id))) {
        throw new Error(`missing-provenance: ${record.id} rendered images disagree with images.json`);
      }
    }
    const orderedRankedRecords = sortRecords(rankedRecords, slides);
    if (context.requiredActivity.size) {
      manifest.activity = [];
      for (const record of orderedRankedRecords) {
        const required = context.requiredActivity.get(record.id);
        if (!required) continue;
        // A simulation assignment needs a runtime model, not just a Visualization label.
        const met = required === "simulation" ? record.simulation === true : activity(record).animation;
        manifest.activity.push({ id: record.id, required, status: met ? "passed" : "failed" });
        if (!met) {
          const reason = required === "simulation" ? "runtime simulation (slide.sims)" : "Rank animation (steps alone do not count)";
          addFailure(`#${record.id}: missing required ${reason}.`, "failed");
        }
      }
    }
    const pulse = (deps.liveness ?? liveness)(orderedRankedRecords, slides, metaphors);
    const allRankable = slides.filter(slide => !slide.frozen).every(slide => manifest.coverage.extracted.includes(slide.id));
    manifest.liveness = {
      status: allRankable ? (pulse.pass ? "passed" : "failed") : "incomplete",
      ...pulse,
    };
    if (allRankable && !pulse.pass) addFailure("Full-deck liveness did not pass.", "failed");
    const reviewerInputs = orderedRankedRecords
      .filter(record => manifest.coverage.extracted.includes(record.id))
      .map(record => ({
        id: record.id,
        revision: sha,
        ...(record.unresolved ? {} : { fingerprint: record.fingerprint }),
        ...(record.unresolved ? { unresolved: true } : {}),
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
        images: record.images,
        visualization: record.visualization,
        text: record.text,
        final: record.final,
        rendered: manifest.artifacts.captures[record.id],
      }));
    await fs.writeFile(join(workingDir, "reviewer-input.json"), `${JSON.stringify({
      revision: sha,
      audience: context.audience,
      policyDecisions: context.policyDecisions,
      records: reviewerInputs,
    }, null, 2)}\n`, { mode: 0o600 });
    manifest.artifacts.reviewerInputs = join(workingDir, "reviewer-input.json");
    manifest.artifacts.logs = Object.fromEntries(checkResults.map(check => [check.name, check.logPath]));
    manifest.artifacts.extract = join(workingDir, "extract.json");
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
      const bytes = await fs.readFile(path);
      if (bytes.length === 0) throw new Error(`Evidence artifact is empty: ${path}`);
    }
    const extractBytes = await fs.readFile(manifest.artifacts.extract);
    const captureBytes = {};
    for (const [id, path] of Object.entries(manifest.artifacts.captures)) {
      captureBytes[id] = await fs.readFile(path);
    }
    manifest.artifactDigests = artifactDigests(extractBytes, captureBytes);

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
      if (metaphorsFile && hash(await fs.readFile(metaphorsFile)) !== manifest.inputs?.metaphorsHash) {
        addFailure("Metaphor pass changed during the run.");
      }
      if (sourcesHash !== await (deps.verificationSourcesFingerprint ?? verificationSourcesFingerprint)(fs, root)) {
        addFailure("Installed integrated verifier sources changed during verification.");
      }
      if (layout && await layoutFingerprint(root, layout, {
        sha,
        gitRoot: checkoutRoot,
        verifyRevisionInput,
      }) !== manifest.inputs?.layoutHash) {
        addFailure("Layout, slide, or deck inputs changed during verification.");
      }
    } catch (error) {
      addFailure(`Could not verify revision-bound inputs after the run: ${error.message}`);
    }
  }
  if (!manifest.firstFailure) manifest.status = "complete";
  if (bundleCreated || extensionAccepted) {
    try {
      manifest.artifacts.runLog = join(workingDir, "run.log");
      await fs.writeFile(manifest.artifacts.runLog, `${runLog.join("\n")}\n`, { mode: 0o600 });
      if (extensionAccepted && manifest.status !== "complete") {
        manifest.artifacts.attempt = join(workingDir, "attempt.json");
        await fs.writeFile(manifest.artifacts.attempt, `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
      } else {
        const persisted = extensionAccepted
          ? rewritePaths(manifest, workingDir, outDir)
          : manifest;
        await fs.writeFile(join(workingDir, "manifest.json"), `${JSON.stringify(persisted, null, 2)}\n`, { mode: 0o600 });
        if (extensionAccepted) {
          const backup = `${outDir}.backup-${randomUUID()}`;
          await rename(outDir, backup);
          try {
            await rename(workingDir, outDir);
          } catch (error) {
            await rename(backup, outDir);
            throw error;
          }
          await rm(backup, { recursive: true, force: true }).catch(() => {});
          Object.assign(manifest, persisted);
        }
      }
    } catch (error) {
      manifest.status = "blocked";
      if (!manifest.firstFailure) manifest.firstFailure = { kind: "blocked", message: `Could not persist manifest: ${error.message}` };
    }
  }
  if (extensionStage && !extensionAccepted) await rm(extensionStage, { recursive: true, force: true }).catch(() => {});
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
