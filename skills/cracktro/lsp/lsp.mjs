#!/usr/bin/env node
import { isMain } from "../is-main.mjs";
// Read-only Language Server Protocol client and code-graph CLI (../lsp.md). Distilled from gh-aw's
// `tools.lsp` integration (actions/setup/js/lsp_client.cjs and lsp_mcp_*.cjs): Content-Length framed
// JSON-RPC over stdio, UTF-16 positions, one anchor file per project, readiness via published
// diagnostics, hardened server environments, and results confined to the workspace root.
// Dependency-free: it spawns a language server the caller installed; it never edits files and never
// sends workspace/executeCommand.

import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import createDebug from "../debug.mjs";
import { tscCommand, tscIn } from "./typescript.mjs";

const debug = createDebug("cracktro:lsp");
const MAX_HEADER_BYTES = 8192;
const MAX_FRAME_BYTES = 64 * 1024 * 1024;
const MAX_WALK_ENTRIES = 50000;
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_ANCHORS = 8;
export const REQUEST_TIMEOUT_MS = 30000;
export const READY_WAIT_MS = 20000;
const SKIP_DIRS = new Set(["node_modules", "vendor", "dist", "build", "out", "target", "testdata", "__pycache__", "site-packages"]);

// LSP SymbolKind numbers (LSP 3.17 §SymbolKind).
export const SYMBOL_KINDS = ["", "file", "module", "namespace", "package", "class", "method", "property", "field", "constructor", "enum", "interface", "function", "variable", "constant", "string", "number", "boolean", "array", "object", "key", "null", "enumMember", "struct", "event", "operator", "typeParameter"];
const CALLABLE = new Set([6, 9, 12]);
const TEST_FILE = /(^|\/)(tests?|__tests__|testing|spec)\/|_test\.go$|(^|\/)test_[^/]*\.py$|_test\.py$|\.(test|spec)\.[cm]?[jt]sx?$/iu;

/** True for conventional test files and test directories in TypeScript/JavaScript, Python and Go. */
export const isTestFile = (/** @type {string} */ rel) => TEST_FILE.test(rel);
const CONTAINER = new Set([2, 3, 4, 5, 10, 11, 23]);

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Built-in servers. `launch` receives the resolved tool path
 * and returns the command, arguments and a hardened environment that keeps the server from running
 * repository code or reaching the network.
 * @typedef {{ name: string, extensions: Record<string, string>, configs: string[], bin: string, install: string, resolveBin?: (dir: string) => string | null, isSource?: (rel: string) => boolean, initializationOptions?: () => object, launch: (bin: string, scratch: string) => { command: string, args: string[], env: NodeJS.ProcessEnv } }} ServerSpec
 * @type {Record<string, ServerSpec>}
 */
export const SERVERS = {
  typescript: {
    name: "typescript",
    extensions: { ".ts": "typescript", ".mts": "typescript", ".cts": "typescript", ".tsx": "typescriptreact", ".js": "javascript", ".mjs": "javascript", ".cjs": "javascript", ".jsx": "javascriptreact" },
    configs: ["tsconfig.json", "jsconfig.json"],
    bin: "tsc",
    install: "npm install --prefix \"$CRACKTRO_LSP_TOOLS\" --ignore-scripts typescript@7.1.2",
    resolveBin: tscIn,
    isSource: rel => !/\.d\.[cm]?ts$/iu.test(rel) && !/\.min\.js$/iu.test(rel),
    initializationOptions: () => ({ disablePushDiagnostics: true, runExternalCode: false }),
    // Keep npm out of reach for automatic type acquisition.
    launch: (bin, scratch) => ({
      ...tscCommand(bin, ["--lsp", "--stdio"]),
      env: { HOME: scratch, TMPDIR: scratch, PATH: "", NoDefaultCurrentDirectoryInExePath: "1" },
    }),
  },
  python: {
    name: "python",
    extensions: { ".py": "python", ".pyi": "python" },
    configs: ["pyproject.toml", "setup.py", "setup.cfg", "pyrightconfig.json"],
    bin: "pyright-langserver",
    install: "npm install --prefix \"$CRACKTRO_LSP_TOOLS\" --ignore-scripts pyright@1.1.399",
    // Run the JS entry with this Node and an empty PATH so Pyright cannot launch a repository-selected interpreter.
    launch: (bin, scratch) => ({ command: process.execPath, args: [realpathSync(bin), "--stdio"], env: { HOME: scratch, TMPDIR: scratch, PATH: join(scratch, "no-bin") } }),
  },
  go: {
    name: "go",
    extensions: { ".go": "go" },
    configs: ["go.mod"],
    bin: "gopls",
    install: "GOBIN=\"$CRACKTRO_LSP_TOOLS/bin\" go install golang.org/x/tools/gopls@v0.24.0",
    initializationOptions: () => ({ symbolScope: "workspace", vulncheck: "Off", staticcheck: false, analysisProgressReporting: false }),
    // gopls runs `go list`: keep the go command offline, on the local toolchain, away from repository drivers and cgo.
    launch: (bin, scratch) => ({ command: bin, args: ["serve"], env: goEnv(scratch) }),
  },
};

function goEnv(/** @type {string} */ scratch) {
  let goroot = process.env.GOROOT;
  let gomodcache = process.env.GOMODCACHE;
  try {
    const env = JSON.parse(execFileSync("go", ["env", "-json", "GOROOT", "GOMODCACHE"], { encoding: "utf8", env: { ...process.env, GOTOOLCHAIN: "local" }, stdio: ["ignore", "pipe", "ignore"] }));
    goroot ||= env.GOROOT;
    gomodcache ||= env.GOMODCACHE;
  } catch {}
  return {
    HOME: scratch,
    TMPDIR: scratch,
    XDG_CACHE_HOME: join(scratch, "cache"),
    PATH: [goroot && join(goroot, "bin"), "/usr/local/go/bin", "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"].filter(Boolean).join(delimiter),
    ...(goroot ? { GOROOT: goroot } : {}),
    // Reuse already-downloaded modules; GOPROXY=off means nothing new is fetched.
    ...(gomodcache ? { GOMODCACHE: gomodcache } : {}),
    GOPATH: join(scratch, "gopath"),
    GOCACHE: join(scratch, "cache", "go-build"),
    GOFLAGS: "",
    GOPROXY: "off",
    GOSUMDB: "off",
    GOTOOLCHAIN: "local",
    GOENV: "off",
    GOWORK: "off",
    GOTELEMETRY: "off",
    GOPACKAGESDRIVER: "off",
    CGO_ENABLED: "0",
    GOMAXPROCS: "2",
  };
}

/** Find a server binary: `--tools`/`CRACKTRO_LSP_TOOLS` (bin/ or node_modules/.bin/), then PATH. */
export function resolveServer(/** @type {ServerSpec} */ spec, tools = process.env.CRACKTRO_LSP_TOOLS) {
  const dirs = [...(tools ? [join(tools, "bin"), join(tools, "node_modules", ".bin")] : []), ...(process.env.PATH ?? "").split(delimiter)];
  for (const dir of dirs) {
    const candidate = spec.resolveBin ? spec.resolveBin(dir) : dir && join(dir, spec.bin);
    if (candidate && existsSync(candidate)) return candidate;
  }
  return null;
}

export function languageOf(/** @type {string} */ file) {
  const ext = extname(file).toLowerCase();
  return Object.values(SERVERS).find(spec => Object.hasOwn(spec.extensions, ext)) ?? null;
}

/** "12:5" (1-based line:column, as editors and grep show) → zero-based LSP position. */
export function parsePosition(/** @type {string} */ text) {
  const match = /^(\d+):(\d+)$/.exec(text);
  if (!match || Number(match[1]) < 1 || Number(match[2]) < 1) return null;
  return { line: Number(match[1]) - 1, character: Number(match[2]) - 1 };
}

/**
 * Spawn a server and speak LSP over stdio. Server requests the client must answer are answered
 * minimally; everything else gets MethodNotFound, which keeps servers from expecting edits or commands.
 * @param {{ command: string, args?: string[], cwd?: string, env?: NodeJS.ProcessEnv, timeoutMs?: number, configuration?: Record<string, unknown>, rootUri?: string | null, log?: (line: string) => void }} options
 */
export function launchServer({ command, args = [], cwd, env = {}, timeoutMs = REQUEST_TIMEOUT_MS, configuration = {}, rootUri = null, log }) {
  const child = spawn(command, args, { cwd, env, shell: false, stdio: ["pipe", "pipe", log ? "pipe" : "ignore"], windowsHide: true });
  if (log) child.stderr.on("data", chunk => log(String(chunk)));
  /** @type {Map<number, { resolve: (value: any) => void, reject: (error: Error) => void, timer: NodeJS.Timeout }>} */
  const pending = new Map();
  /** @type {Set<(method: string, params: any) => void>} */
  const listeners = new Set();
  let nextId = 0;
  /** @type {Error | null} */
  let failure = null;
  let buffer = Buffer.alloc(0);
  const closed = new Promise(done => child.once("close", done));

  function fail(/** @type {string} */ reason) {
    if (failure) return;
    debug("fail: %s", reason);
    failure = new Error(reason);
    for (const { reject, timer } of pending.values()) {
      clearTimeout(timer);
      reject(failure);
    }
    pending.clear();
    child.stdin.destroy();
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  }

  function send(/** @type {object} */ message) {
    if (failure) throw failure;
    const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", ...message }));
    child.stdin.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`), body]));
  }

  function answer(/** @type {string} */ method, /** @type {any} */ params) {
    switch (method) {
      case "workspace/configuration":
        return { result: (isRecord(params) && Array.isArray(params.items) ? params.items : []).map(item => (isRecord(item) && typeof item.section === "string" && Object.hasOwn(configuration, item.section) ? configuration[item.section] : null)) };
      case "workspace/workspaceFolders":
        return { result: rootUri ? [{ uri: rootUri, name: "workspace" }] : null };
      case "client/registerCapability":
      case "client/unregisterCapability":
      case "window/workDoneProgress/create":
      case "window/showMessageRequest":
        return { result: null };
      default:
        return { error: { code: -32601, message: "Method not supported" } };
    }
  }

  function receive(/** @type {any} */ message) {
    if (!isRecord(message) || message.jsonrpc !== "2.0") throw new Error("Invalid LSP envelope");
    debug("<- %s %s", message.method ?? "response", message.id ?? "");
    if (typeof message.method === "string") {
      if (Object.hasOwn(message, "id")) send({ id: message.id, ...answer(message.method, message.params) });
      else for (const listener of listeners) listener(message.method, message.params);
      return;
    }
    const waiter = typeof message.id === "number" ? pending.get(message.id) : undefined;
    if (!waiter) return;
    pending.delete(message.id);
    clearTimeout(waiter.timer);
    if (isRecord(message.error)) waiter.reject(Object.assign(new Error(`LSP error ${message.error.code}: ${message.error.message}`), { code: message.error.code }));
    else waiter.resolve(message.result);
  }

  child.stdout.on("data", chunk => {
    if (failure) return;
    buffer = Buffer.concat([buffer, chunk]);
    try {
      for (;;) {
        const end = buffer.indexOf("\r\n\r\n");
        if (end < 0) {
          if (buffer.length > MAX_HEADER_BYTES) throw new Error("LSP header too large");
          return;
        }
        const length = Number(/content-length:\s*(\d+)/i.exec(buffer.toString("latin1", 0, end))?.[1]);
        if (!Number.isSafeInteger(length) || length <= 0 || length > MAX_FRAME_BYTES) throw new Error("Invalid LSP content length");
        if (buffer.length < end + 4 + length) return;
        const body = buffer.subarray(end + 4, end + 4 + length);
        buffer = buffer.subarray(end + 4 + length);
        receive(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)));
      }
    } catch (error) {
      fail(`Invalid LSP stream: ${/** @type {Error} */ (error).message}`);
    }
  });
  child.once("error", error => fail(`Cannot start ${command}: ${error.message}`));
  child.stdin.on("error", () => fail("LSP request stream failed"));
  child.once("exit", (code, signal) => fail(`LSP server exited (${signal ?? code})`));

  const client = {
    /** @returns {Promise<any>} */
    request(/** @type {string} */ method, /** @type {unknown} */ params, ms = timeoutMs) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(Object.assign(new Error(`LSP ${method} timed out after ${ms} ms`), { code: "ETIMEDOUT" }));
        }, ms);
        pending.set(id, { resolve, reject, timer });
        try {
          send({ id, method, params });
        } catch (error) {
          clearTimeout(timer);
          pending.delete(id);
          reject(error);
        }
      });
    },
    notify(/** @type {string} */ method, /** @type {unknown} */ params) {
      send({ method, params });
    },
    onNotification(/** @type {(method: string, params: any) => void} */ listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    alive: () => !failure,
    async close() {
      if (!failure) {
        try {
          await client.request("shutdown", null, 2000);
          send({ method: "exit" });
        } catch {}
        child.stdin.end();
      }
      const timer = setTimeout(() => fail("LSP client closed"), 1000);
      await closed;
      clearTimeout(timer);
      fail("LSP client closed");
    },
  };
  return client;
}

const CLIENT_CAPABILITIES = {
  general: { positionEncodings: ["utf-16"] },
  // Do not advertise workspace.workspaceFolders: Pyright 1.1.399 then waits forever before analyzing.
  workspace: { symbol: {}, configuration: true },
  window: { workDoneProgress: true },
  textDocument: {
    synchronization: { didSave: false },
    documentSymbol: { hierarchicalDocumentSymbolSupport: true },
    definition: { linkSupport: true },
    typeDefinition: { linkSupport: true },
    implementation: { linkSupport: true },
    references: {},
    hover: { contentFormat: ["plaintext", "markdown"] },
    callHierarchy: {},
    diagnostic: {},
    publishDiagnostics: {},
  },
};

/**
 * Open a repository as one workspace: initialize, open one anchor source per project, and wait until
 * diagnostics for the anchors (pulled from TypeScript, pushed by Pyright and gopls).
 * @param {{ root: string, language: string, tools?: string, timeoutMs?: number, readyMs?: number, launch?: { command: string, args: string[], env: NodeJS.ProcessEnv }, log?: (line: string) => void }} options
 */
export async function openWorkspace({ root, language, tools, timeoutMs = REQUEST_TIMEOUT_MS, readyMs = READY_WAIT_MS, launch, log }) {
  const spec = SERVERS[language];
  if (!spec) throw new Error(`Unknown language "${language}"; use ${Object.keys(SERVERS).join(", ")}`);
  const workspace = realpathSync(resolve(root));
  const rootUri = pathToFileURL(workspace).href;
  const bin = launch ? null : resolveServer(spec, tools);
  if (!launch && !bin) throw new Error(`${spec.bin} not found. Install it with:\n  ${spec.install}\nthen pass --tools "$CRACKTRO_LSP_TOOLS" or put it on PATH.`);
  const scratch = join(tmpdir(), "cracktro-lsp");
  mkdirSync(scratch, { recursive: true });
  const { command, args, env } = launch ?? spec.launch(/** @type {string} */ (bin), scratch);
  debug("launch %s %o in %s", command, args, workspace);
  const server = launchServer({ command, args, cwd: scratch, env, timeoutMs, rootUri, log, configuration: { python: {}, "python.analysis": { diagnosticMode: "openFilesOnly", autoSearchPaths: true } } });
  /** @type {Set<string>} */
  const diagnosed = new Set();
  server.onNotification((method, params) => {
    if (method === "textDocument/publishDiagnostics" && isRecord(params) && typeof params.uri === "string") diagnosed.add(params.uri);
  });
  const init = await server.request("initialize", {
    processId: process.pid,
    rootUri,
    workspaceFolders: [{ uri: rootUri, name: "workspace" }],
    capabilities: CLIENT_CAPABILITIES,
    initializationOptions: spec.initializationOptions?.() ?? {},
  });
  if (!isRecord(init) || !isRecord(init.capabilities)) throw new Error("Invalid LSP initialize result");
  const capabilities = init.capabilities;
  if (capabilities.positionEncoding !== undefined && capabilities.positionEncoding !== "utf-16") throw new Error("Server does not use UTF-16 positions");
  server.notify("initialized", {});

  /** @type {Set<string>} */
  const opened = new Set();
  const uriOf = (/** @type {string} */ rel) => pathToFileURL(join(workspace, rel)).href;
  const relOf = (/** @type {string} */ uri) => {
    if (typeof uri !== "string" || !uri.startsWith("file:")) return null;
    let absolute;
    try {
      absolute = fileURLToPath(uri);
    } catch {
      return null;
    }
    const rel = relative(workspace, absolute);
    return rel && !rel.startsWith("..") && !rel.startsWith(sep) && !/^[a-z]:/i.test(rel) ? rel.split(sep).join("/") : null;
  };

  function open(/** @type {string} */ rel) {
    const uri = uriOf(rel);
    if (opened.has(uri)) return uri;
    const languageId = spec.extensions[extname(rel).toLowerCase()];
    if (!languageId) throw new Error(`${rel} is not a ${spec.name} source`);
    const text = readFileSync(join(workspace, rel), "utf8");
    opened.add(uri);
    server.notify("textDocument/didOpen", { textDocument: { uri, languageId, version: 1, text } });
    return uri;
  }

  async function ready(/** @type {string[]} */ uris, ms = readyMs) {
    const provider = capabilities.diagnosticProvider;
    if (ms > 0 && isRecord(provider)) {
      await Promise.all(uris.filter(uri => !diagnosed.has(uri)).map(async uri => {
        try {
          const report = await server.request("textDocument/diagnostic", { textDocument: { uri }, identifier: provider.identifier }, ms);
          if (!isRecord(report) || report.kind !== "full" || !Array.isArray(report.items)) throw new Error(`Invalid LSP diagnostic report for ${uri}`);
          diagnosed.add(uri);
        } catch (error) {
          if (error.code !== "ETIMEDOUT") throw error;
          debug("%s", error.message);
        }
      }));
      return uris.every(uri => diagnosed.has(uri));
    }
    const deadline = Date.now() + ms;
    while (Date.now() < deadline && server.alive() && !uris.every(uri => diagnosed.has(uri))) await new Promise(done => setTimeout(done, 100));
    return uris.every(uri => diagnosed.has(uri));
  }

  const files = listSources(workspace, spec);
  const anchors = findAnchors(files, spec);
  try {
    const loaded = await ready(anchors.map(open));
    debug("anchors %o loaded=%s", anchors, loaded);
    return { spec, root: workspace, capabilities, files, anchors, loaded, open, ready, relOf, uriOf, request: server.request, alive: server.alive, close: server.close };
  } catch (error) {
    await server.close();
    throw error;
  }
}

/** Repository sources for a server: `git ls-files` when available (tracked + untracked, not ignored), else a bounded walk. */
export function listSources(/** @type {string} */ root, /** @type {ServerSpec} */ spec) {
  let paths;
  try {
    paths = execFileSync("git", ["-c", "core.quotepath=off", "ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }).split("\0").filter(Boolean);
  } catch {
    paths = [];
    const queue = [""];
    for (let index = 0, seen = 0; index < queue.length && seen < MAX_WALK_ENTRIES; index++) {
      let entries;
      try {
        entries = readdirSync(join(root, queue[index]), { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (++seen > MAX_WALK_ENTRIES) break;
        const rel = queue[index] ? `${queue[index]}/${entry.name}` : entry.name;
        if (entry.isDirectory()) queue.push(rel);
        else if (entry.isFile()) paths.push(rel);
      }
    }
  }
  return paths
    .filter(rel => rel.split("/").every(part => part && !part.startsWith(".") && !SKIP_DIRS.has(part.toLowerCase())))
    .filter(rel => Object.hasOwn(spec.extensions, extname(rel).toLowerCase()) || spec.configs.includes(rel.split("/").pop() ?? ""))
    .filter(rel => {
      try {
        const stat = statSync(join(root, rel));
        return stat.isFile() && stat.size <= MAX_FILE_BYTES;
      } catch {
        return false;
      }
    })
    .sort();
}

/** One source per project directory (nearest config wins), at most MAX_ANCHORS; else the first source. */
export function findAnchors(/** @type {string[]} */ files, /** @type {ServerSpec} */ spec) {
  const configs = files.filter(rel => spec.configs.includes(rel.split("/").pop() ?? "")).map(rel => (rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : ""));
  const sources = files.filter(rel => Object.hasOwn(spec.extensions, extname(rel).toLowerCase()) && (spec.isSource?.(rel) ?? true));
  const projectOf = (/** @type {string} */ rel) => configs.filter(dir => !dir || rel.startsWith(`${dir}/`)).reduce((a, b) => (b.length > a.length ? b : a), "");
  /** @type {string[]} */
  const anchors = [];
  for (const dir of [...new Set(configs)].sort((a, b) => a.length - b.length || (a < b ? -1 : 1))) {
    const anchor = sources.find(rel => projectOf(rel) === dir && (!dir || rel.startsWith(`${dir}/`)));
    if (anchor && !anchors.includes(anchor)) anchors.push(anchor);
    if (anchors.length >= MAX_ANCHORS) break;
  }
  if (!anchors.length && sources.length) anchors.push(sources[0]);
  return anchors;
}

/** Flatten DocumentSymbol[] or SymbolInformation[] into rows with qualified names. */
export function flattenSymbols(/** @type {any[] | null} */ items, /** @type {string} */ path, prefix = "") {
  /** @type {{ name: string, qualified: string, kind: string, kindId: number, path: string, line: number, column: number, range: any, selection: any }[]} */
  const rows = [];
  for (const item of items ?? []) {
    if (!isRecord(item) || typeof item.name !== "string") continue;
    const range = item.range ?? item.location?.range;
    const selection = item.selectionRange ?? range;
    if (!range?.start || !selection?.start) continue;
    const qualified = prefix ? `${prefix}.${item.name}` : item.containerName ? `${item.containerName}.${item.name}` : item.name;
    rows.push({ name: item.name, qualified, kind: SYMBOL_KINDS[item.kind] ?? String(item.kind), kindId: item.kind, path, line: selection.start.line + 1, column: selection.start.character + 1, range, selection });
    if (Array.isArray(item.children)) rows.push(...flattenSymbols(item.children, path, CONTAINER.has(item.kind) || CALLABLE.has(item.kind) ? qualified : prefix));
  }
  return rows;
}

/** Normalize Location | Location[] | LocationLink[] to confined {path, line, column} rows; count the rest. */
export function confineLocations(/** @type {any} */ result, /** @type {(uri: string) => string | null} */ relOf) {
  const list = result == null ? [] : Array.isArray(result) ? result : [result];
  const locations = [];
  let external = 0;
  const seen = new Set();
  for (const item of list) {
    const uri = item?.uri ?? item?.targetUri;
    const range = item?.range ?? item?.targetSelectionRange ?? item?.targetRange;
    const path = typeof uri === "string" ? relOf(uri) : null;
    if (!path || !range?.start) {
      external++;
      continue;
    }
    const key = `${path}:${range.start.line}:${range.start.character}`;
    if (seen.has(key)) continue;
    seen.add(key);
    locations.push({ path, line: range.start.line + 1, column: range.start.character + 1 });
  }
  locations.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.line - b.line || a.column - b.column));
  return { locations, external };
}

/** @typedef {Awaited<ReturnType<typeof openWorkspace>>} Workspace */

async function documentSymbols(/** @type {Workspace} */ ws, /** @type {string} */ rel) {
  const uri = ws.open(rel);
  return flattenSymbols(await ws.request("textDocument/documentSymbol", { textDocument: { uri } }), rel);
}

/** Resolve `file` + `line:col` or a symbol name (qualified or plain) to a zero-based position. */
export async function target(/** @type {Workspace} */ ws, /** @type {string} */ rel, /** @type {string} */ at) {
  const uri = ws.open(rel);
  await ws.ready([uri], 5000);
  const position = parsePosition(at);
  if (position) return { uri, position };
  const symbols = await documentSymbols(ws, rel);
  const symbol = symbols.find(s => s.qualified === at) ?? symbols.find(s => s.name === at);
  if (!symbol) throw new Error(`No symbol "${at}" in ${rel}; run: symbols ${rel}`);
  return { uri, position: symbol.selection.start };
}

/** Distinct call sites, ignoring duplicate ranges from the server. */
export function callSites(/** @type {any} */ ranges) {
  if (!Array.isArray(ranges) || !ranges.length) return 1;
  return new Set(ranges.map(range => `${range?.start?.line}:${range?.start?.character}`)).size;
}

async function pool(/** @type {any[]} */ items, /** @type {number} */ limit, /** @type {(item: any) => Promise<void>} */ worker) {
  let index = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (index < items.length) await worker(items[index++]);
    }),
  );
}

/**
 * Build a call graph from documentSymbol + callHierarchy/outgoingCalls. Nodes are callable symbols
 * (`path#Qualified.name`), edges are caller → callee inside the workspace. `level: "file"` collapses to files.
 * Output is graph.md input (`{ nodes, edges, directed }`) plus `coverage` and `callSites`.
 * @param {Workspace} ws
 * @param {{ include?: string[], tests?: boolean, maxFiles?: number, maxSymbols?: number, level?: "symbol" | "file", concurrency?: number }} [options]
 */
export async function callGraph(ws, { include = [], tests = true, maxFiles = 200, maxSymbols = 2000, level = "symbol", concurrency = 8 } = {}) {
  if (!ws.capabilities.callHierarchyProvider) throw new Error(`${ws.spec.name} server does not advertise callHierarchyProvider`);
  const files = ws.files.filter(rel => Object.hasOwn(ws.spec.extensions, extname(rel).toLowerCase()) && (ws.spec.isSource?.(rel) ?? true) && (tests || !isTestFile(rel)) && (!include.length || include.some(prefix => rel === prefix || rel.startsWith(prefix.replace(/\/?$/, "/")))));
  const selected = files.slice(0, maxFiles);
  /** @type {Map<string, { id: string, path: string, name: string, kind: string, line: number }>} */
  const byPosition = new Map();
  /** @type {Map<string, { id: string, path: string, name: string, kind: string, line: number }>} */
  const byLine = new Map();
  /** @type {ReturnType<typeof flattenSymbols>} */
  const callables = [];
  await pool(selected, concurrency, async rel => {
    for (const symbol of await documentSymbols(ws, rel).catch(() => [])) {
      if (!CALLABLE.has(symbol.kindId) || callables.length >= maxSymbols) continue;
      callables.push(symbol);
      const node = { id: `${rel}#${symbol.qualified}`, path: rel, name: symbol.qualified, kind: symbol.kind, line: symbol.line };
      byPosition.set(`${rel}:${symbol.selection.start.line}:${symbol.selection.start.character}`, node);
      byLine.set(`${rel}:${symbol.selection.start.line}:${symbol.name}`, node);
    }
  });
  /** @type {Map<string, any>} */
  const nodes = new Map();
  /** @type {Map<string, [string, string, number]>} */
  const edges = new Map();
  let external = 0;
  let failed = 0;
  const nodeFor = (/** @type {any} */ item) => {
    const rel = ws.relOf(item?.uri);
    const start = item?.selectionRange?.start;
    if (!rel || !start) return null;
    if (level === "file") return { id: rel, path: rel, name: rel, kind: "file", line: 1 };
    // Servers may place call-hierarchy selection ranges differently from documentSymbol; fall back to line + name.
    return byPosition.get(`${rel}:${start.line}:${start.character}`) ?? byLine.get(`${rel}:${start.line}:${item.name}`) ?? { id: `${rel}#${item.name}`, path: rel, name: item.name, kind: SYMBOL_KINDS[item.kind] ?? String(item.kind), line: start.line + 1 };
  };
  await pool(callables, concurrency, async symbol => {
    try {
      const items = await ws.request("textDocument/prepareCallHierarchy", { textDocument: { uri: ws.uriOf(symbol.path) }, position: symbol.selection.start });
      for (const item of items ?? []) {
        const from = nodeFor(item);
        if (!from) continue;
        nodes.set(from.id, from);
        for (const call of (await ws.request("callHierarchy/outgoingCalls", { item })) ?? []) {
          const to = nodeFor(call.to);
          if (!to) {
            external++;
            continue;
          }
          if (to.id === from.id && level === "file") continue;
          nodes.set(to.id, to);
          const key = `${from.id}\0${to.id}`;
          const edge = edges.get(key) ?? [from.id, to.id, 0];
          edge[2] += callSites(call.fromRanges);
          edges.set(key, edge);
        }
      }
    } catch (error) {
      debug("call hierarchy failed for %s: %s", symbol.qualified, /** @type {Error} */ (error).message);
      failed++;
    }
  });
  const sorted = [...nodes.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  const ordered = [...edges.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
  return {
    directed: true,
    language: ws.spec.name,
    coverage: { files: selected.length, filesAvailable: files.length, symbols: callables.length, failed, externalCalls: external, loaded: ws.loaded },
    nodes: sorted.map(node => ({ id: node.id, label: node.name, group: node.path.includes("/") ? node.path.slice(0, node.path.lastIndexOf("/")) : ".", data: { kind: node.kind, path: node.path, line: node.line } })),
    edges: ordered.map(([from, to]) => [from, to]),
    // Distinct call sites per edge, aligned with `edges` (kept out of the edge label slot).
    callSites: ordered.map(edge => edge[2]),
  };
}

const USAGE = `Usage: node lsp.mjs <command> [args] [--root <dir>] [--lang typescript|python|go] [--tools <dir>]

Commands (all print JSON; positions are 1-based line:column; <at> is line:column or a symbol name):
  servers                          resolved server per language and its install command
  symbols <file>                   outline of a file (documentSymbol)
  find <query> [--kind function]   workspace symbol search (workspace/symbol)
  def <file> <at>                  definition locations
  refs <file> <at>                 references, including the declaration
  impl <file> <at>                 implementations of an interface or abstract member
  hover <file> <at>                type signature and docs
  calls <file> <at> [--direction in|out] [--depth 1]   call hierarchy tree
  graph [--include <dir>] [--no-tests] [--level symbol|file] [--max-files 200]   call graph for graph.md
`;

/** @param {string[]} argv */
export async function main(argv = process.argv.slice(2), /** @type {(text: string) => void} */ write = text => process.stdout.write(text)) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      root: { type: "string", default: "." },
      lang: { type: "string" },
      tools: { type: "string" },
      kind: { type: "string" },
      direction: { type: "string", default: "out" },
      depth: { type: "string", default: "1" },
      include: { type: "string", multiple: true, default: [] },
      level: { type: "string", default: "symbol" },
      "max-files": { type: "string", default: "200" },
      "max-symbols": { type: "string", default: "2000" },
      limit: { type: "string", default: "200" },
      "ready-ms": { type: "string", default: String(READY_WAIT_MS) },
      "no-tests": { type: "boolean", default: false },
      verbose: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  const [command, ...rest] = positionals;
  const print = (/** @type {unknown} */ value) => write(`${JSON.stringify(value, null, 2)}\n`);
  if (!command || values.help) {
    write(USAGE);
    return command || values.help ? 0 : 1;
  }
  const tools = values.tools ?? process.env.CRACKTRO_LSP_TOOLS;
  if (command === "servers") {
    print(Object.values(SERVERS).map(spec => ({ language: spec.name, bin: resolveServer(spec, tools), extensions: Object.keys(spec.extensions), install: spec.install })));
    return 0;
  }
  const root = resolve(values.root);
  const takesFile = ["symbols", "def", "refs", "impl", "hover", "calls"].includes(command);
  const file = takesFile ? rest[0] : undefined;
  const language = values.lang ?? (file ? languageOf(file)?.name : undefined) ?? dominantLanguage(root);
  if (!language) throw new Error("Cannot infer the language; pass --lang typescript|python|go");
  const rel = file ? relative(realpathSync(root), realpathSync(resolve(root, file))).split(sep).join("/") : "";
  if (rel.startsWith("..")) throw new Error(`${file} is outside --root`);
  const ws = await openWorkspace({ root, language, tools, readyMs: Number(values["ready-ms"]), log: values.verbose ? line => process.stderr.write(line) : undefined });
  const limit = Number(values.limit);
  try {
    const at = async () => {
      if (!file || !rest[1]) throw new Error(`${command} needs <file> <line:column|symbol>`);
      return target(ws, rel, rest[1]);
    };
    switch (command) {
      case "symbols":
        if (!file) throw new Error("symbols needs <file>");
        print((await documentSymbols(ws, rel)).map(({ range, selection, kindId, ...row }) => row));
        break;
      case "find": {
        if (!rest[0]) throw new Error("find needs <query>");
        const result = (await ws.request("workspace/symbol", { query: rest[0] })) ?? [];
        const rows = [];
        let external = 0;
        for (const item of result) {
          // WorkspaceSymbol entries without a range need workspaceSymbol/resolve; skip them like gh-aw does.
          const path = item?.location?.range ? ws.relOf(item.location.uri) : null;
          if (!path) {
            external++;
            continue;
          }
          const row = { name: item.name, container: item.containerName || undefined, kind: SYMBOL_KINDS[item.kind] ?? String(item.kind), path, line: item.location.range.start.line + 1, column: item.location.range.start.character + 1 };
          if (!values.kind || row.kind === values.kind) rows.push(row);
        }
        print({ query: rest[0], loaded: ws.loaded, results: rows.slice(0, limit), truncated: rows.length > limit, external });
        break;
      }
      case "def":
      case "refs":
      case "impl": {
        const { uri, position } = await at();
        const method = { def: "textDocument/definition", refs: "textDocument/references", impl: "textDocument/implementation" }[command];
        const params = { textDocument: { uri }, position, ...(command === "refs" ? { context: { includeDeclaration: true } } : {}) };
        const { locations, external } = confineLocations(await ws.request(method, params), ws.relOf);
        print({ at: { path: rel, line: position.line + 1, column: position.character + 1 }, count: locations.length, locations: locations.slice(0, limit), truncated: locations.length > limit, external });
        break;
      }
      case "hover": {
        const { uri, position } = await at();
        const hover = await ws.request("textDocument/hover", { textDocument: { uri }, position });
        const contents = hover?.contents;
        const text = typeof contents === "string" ? contents : Array.isArray(contents) ? contents.map(c => (typeof c === "string" ? c : c.value)).join("\n") : (contents?.value ?? null);
        print({ at: { path: rel, line: position.line + 1, column: position.character + 1 }, hover: text });
        break;
      }
      case "calls": {
        const { uri, position } = await at();
        const incoming = values.direction === "in";
        const depth = Math.max(1, Math.min(5, Number(values.depth) || 1));
        const items = (await ws.request("textDocument/prepareCallHierarchy", { textDocument: { uri }, position })) ?? [];
        const seen = new Set();
        const expand = async (/** @type {any} */ item, /** @type {number} */ level) => {
          const path = ws.relOf(item.uri);
          const node = { name: item.name, kind: SYMBOL_KINDS[item.kind] ?? String(item.kind), path: path ?? "(external)", line: item.selectionRange.start.line + 1 };
          const key = `${item.uri}:${item.selectionRange.start.line}:${item.name}`;
          if (level >= depth || seen.has(key) || !path) return node;
          seen.add(key);
          const calls = (await ws.request(incoming ? "callHierarchy/incomingCalls" : "callHierarchy/outgoingCalls", { item })) ?? [];
          const children = [];
          for (const call of calls) children.push({ ...(await expand(incoming ? call.from : call.to, level + 1)), sites: callSites(call.fromRanges) });
          return { ...node, [incoming ? "callers" : "callees"]: children };
        };
        const roots = [];
        for (const item of items) roots.push(await expand(item, 0));
        print({ direction: incoming ? "in" : "out", depth, roots });
        break;
      }
      case "graph":
        print(await callGraph(ws, { include: values.include, tests: !values["no-tests"], maxFiles: Number(values["max-files"]), maxSymbols: Number(values["max-symbols"]), level: values.level === "file" ? "file" : "symbol" }));
        break;
      default:
        throw new Error(`Unknown command "${command}"\n${USAGE}`);
    }
  } finally {
    await ws.close();
  }
  return 0;
}

function dominantLanguage(/** @type {string} */ root) {
  let best = null;
  let bestCount = 0;
  for (const spec of Object.values(SERVERS)) {
    const count = listSources(root, spec).filter(rel => Object.hasOwn(spec.extensions, extname(rel).toLowerCase())).length;
    if (count > bestCount) [best, bestCount] = [spec.name, count];
  }
  return best;
}

if (isMain(import.meta.url)) {
  main().then(
    code => (process.exitCode = code),
    error => {
      process.stderr.write(`lsp: ${error.message}\n`);
      process.exitCode = 1;
    },
  );
}
