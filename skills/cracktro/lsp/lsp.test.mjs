import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { callGraph, callSites, confineLocations, findAnchors, flattenSymbols, isTestFile, launchServer, openWorkspace, parsePosition, resolveServer, SERVERS, target } from "./lsp.mjs";

const dir = mkdtempSync(join(tmpdir(), "cracktro-lsp-test-"));
after(() => rmSync(dir, { recursive: true, force: true }));

// A minimal LSP server: asks the client for configuration, publishes diagnostics on open, and returns
// canned symbols, call hierarchy and locations, including ones outside the workspace.
const fakeServer = join(dir, "fake-server.mjs");
writeFileSync(
  fakeServer,
  `let buffer = Buffer.alloc(0);
let configReply = null;
const send = message => {
  const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", ...message }));
  process.stdout.write(Buffer.concat([Buffer.from("Content-Length: " + body.length + "\\r\\n\\r\\n"), body]));
};
const range = (line, character) => ({ start: { line, character }, end: { line, character: character + 3 } });
const item = (uri, name, line) => ({ name, kind: 12, uri, range: range(line, 0), selectionRange: range(line, 9) });
let root = "";
const handle = message => {
  const { id, method, params } = message;
  if (method === undefined) {
    if (id === 900) configReply = message;
    return;
  }
  if (method === "initialize") {
    root = params.rootUri;
    if (process.env.FAKE_BAD_FRAME) return process.stdout.write("Content-Length: nope\\r\\n\\r\\n{}");
    return send({ id, result: { capabilities: { documentSymbolProvider: true, callHierarchyProvider: true, referencesProvider: true, hoverProvider: true } } });
  }
  if (method === "initialized") return send({ id: 900, method: "workspace/configuration", params: { items: [{ section: "fake" }, { section: "other" }] } });
  if (method === "textDocument/didOpen") return send({ method: "textDocument/publishDiagnostics", params: { uri: params.textDocument.uri, diagnostics: [] } });
  if (method === "textDocument/documentSymbol") {
    return send({ id, result: [
      { name: "Box", kind: 5, range: range(0, 0), selectionRange: range(0, 6), children: [{ name: "open", kind: 6, range: range(1, 2), selectionRange: range(1, 2) }] },
      { name: "main", kind: 12, range: range(3, 0), selectionRange: range(3, 9) },
    ] });
  }
  if (method === "textDocument/prepareCallHierarchy") {
    const line = params.position.line;
    return send({ id, result: [item(params.textDocument.uri, line === 3 ? "main" : "open", line)] });
  }
  if (method === "callHierarchy/outgoingCalls") {
    if (params.item.name !== "main") return send({ id, result: [] });
    const open = { ...item(params.item.uri, "open", 1), selectionRange: range(1, 2) };
    return send({ id, result: [
      { to: open, fromRanges: [range(4, 2), range(4, 2), range(5, 2)] },
      { to: item("file:///usr/lib/outside.ts", "escape", 0), fromRanges: [range(6, 2)] },
    ] });
  }
  if (method === "textDocument/references") {
    return send({ id, result: [
      { uri: root + "/src/a.ts", range: range(3, 9) },
      { uri: root + "/src/a.ts", range: range(3, 9) },
      { uri: "file:///etc/passwd", range: range(0, 0) },
      { uri: root + "/../escape.ts", range: range(0, 0) },
    ] });
  }
  if (method === "textDocument/hover") return send({ id, result: { contents: JSON.stringify(configReply) } });
  if (method === "shutdown") return send({ id, result: null });
  if (method === "exit") process.exit(0);
  if (id !== undefined) send({ id, error: { code: -32601, message: "nope" } });
};
process.stdin.on("data", chunk => {
  buffer = Buffer.concat([buffer, chunk]);
  for (;;) {
    const end = buffer.indexOf("\\r\\n\\r\\n");
    if (end < 0) return;
    const length = Number(/Content-Length: (\\d+)/i.exec(buffer.toString("latin1", 0, end))[1]);
    if (buffer.length < end + 4 + length) return;
    const body = buffer.subarray(end + 4, end + 4 + length).toString("utf8");
    buffer = buffer.subarray(end + 4 + length);
    handle(JSON.parse(body));
  }
});
`,
);

const workspace = join(dir, "repo");
mkdirSync(join(workspace, "src"), { recursive: true });
writeFileSync(join(workspace, "tsconfig.json"), "{}");
writeFileSync(join(workspace, "src", "a.ts"), "class Box {\n  open() {}\n}\nfunction main() {\n  new Box().open();\n}\n");
const launch = { command: process.execPath, args: [fakeServer], env: {} };

test("parsePosition converts 1-based line:column to zero-based LSP positions", () => {
  assert.deepEqual(parsePosition("12:5"), { line: 11, character: 4 });
  assert.equal(parsePosition("0:1"), null);
  assert.equal(parsePosition("main"), null);
});

test("isTestFile recognizes test files in each language", () => {
  for (const rel of ["pkg/a_test.go", "tests/test_x.py", "app/test_x.py", "src/a.test.ts", "src/a.spec.mjs", "src/__tests__/a.ts"]) assert.ok(isTestFile(rel), rel);
  for (const rel of ["pkg/a.go", "app/latest.py", "src/contest.ts"]) assert.ok(!isTestFile(rel), rel);
});

test("findAnchors opens one source per project config", () => {
  const files = ["go.mod", "a/b.go", "main.go", "tools/go.mod", "tools/gen.go"];
  assert.deepEqual(findAnchors(files, SERVERS.go), ["a/b.go", "tools/gen.go"]);
  assert.deepEqual(findAnchors(["x.py", "pkg/y.py"], SERVERS.python), ["x.py"]);
  assert.deepEqual(findAnchors(["tsconfig.json", "src/a.d.ts", "src/a.ts"], SERVERS.typescript), ["src/a.ts"]);
});

test("flattenSymbols qualifies nested members", () => {
  const rows = flattenSymbols([{ name: "Box", kind: 5, range: { start: { line: 0, character: 0 } }, selectionRange: { start: { line: 0, character: 6 } }, children: [{ name: "open", kind: 6, range: { start: { line: 1, character: 2 } } }] }], "a.ts");
  assert.deepEqual(rows.map(row => [row.qualified, row.kind, row.line, row.column]), [["Box", "class", 1, 7], ["Box.open", "method", 2, 3]]);
});

test("confineLocations drops locations outside the workspace and duplicates", () => {
  const relOf = uri => (uri.startsWith("file:///ws/") ? uri.slice("file:///ws/".length) : null);
  const r = { start: { line: 0, character: 0 } };
  const { locations, external } = confineLocations([{ uri: "file:///ws/b.ts", range: r }, { targetUri: "file:///ws/a.ts", targetSelectionRange: r }, { uri: "file:///ws/b.ts", range: r }, { uri: "file:///etc/hosts", range: r }], relOf);
  assert.deepEqual(locations, [{ path: "a.ts", line: 1, column: 1 }, { path: "b.ts", line: 1, column: 1 }]);
  assert.equal(external, 1);
});

test("callSites counts distinct ranges", () => {
  const r = (line, character) => ({ start: { line, character } });
  assert.equal(callSites([r(1, 2), r(1, 2), r(3, 0)]), 2);
  assert.equal(callSites(undefined), 1);
});

test("openWorkspace answers server requests, waits for diagnostics and confines references", async () => {
  const ws = await openWorkspace({ root: workspace, language: "typescript", launch, readyMs: 5000, timeoutMs: 5000 });
  try {
    assert.equal(ws.loaded, true);
    assert.deepEqual(ws.anchors, ["src/a.ts"]);
    const { uri, position } = await target(ws, "src/a.ts", "main");
    assert.deepEqual(position, { line: 3, character: 9 });
    const hover = await ws.request("textDocument/hover", { textDocument: { uri }, position });
    assert.deepEqual(JSON.parse(hover.contents).result, [null, null]);
    const refs = confineLocations(await ws.request("textDocument/references", { textDocument: { uri }, position, context: { includeDeclaration: true } }), ws.relOf);
    assert.deepEqual(refs, { locations: [{ path: "src/a.ts", line: 4, column: 10 }], external: 2 });
    await assert.rejects(ws.request("workspace/executeCommand", {}), /-32601/);
  } finally {
    await ws.close();
  }
});

test("callGraph emits graph.md input with in-workspace edges only", async () => {
  const ws = await openWorkspace({ root: workspace, language: "typescript", launch, readyMs: 5000, timeoutMs: 5000 });
  try {
    const graph = await callGraph(ws);
    assert.equal(graph.directed, true);
    assert.deepEqual(graph.edges, [["src/a.ts#main", "src/a.ts#Box.open"]]);
    assert.deepEqual(graph.callSites, [2]);
    assert.equal(graph.coverage.externalCalls, 1);
    assert.deepEqual(graph.nodes.map(node => [node.id, node.label, node.group, node.data.kind]), [["src/a.ts#Box.open", "Box.open", "src", "method"], ["src/a.ts#main", "main", "src", "function"]]);
    const files = await callGraph(ws, { level: "file" });
    assert.deepEqual(files.edges, []);
  } finally {
    await ws.close();
  }
});

test("native TypeScript loads the project via pull diagnostics and finds unopened symbols", async t => {
  if (!process.env.CRACKTRO_REQUIRE_TYPESCRIPT && !resolveServer(SERVERS.typescript)) return t.skip("requires TypeScript 7 (tsc on PATH or CRACKTRO_LSP_TOOLS)");
  const root = new URL("./fixtures/ts/", import.meta.url);
  const ws = await openWorkspace({ root: fileURLToPath(root), language: "typescript", readyMs: 5000 });
  try {
    assert.equal(ws.loaded, true);
    assert.deepEqual(ws.anchors, ["src/math.ts"]);
    const symbols = await ws.request("workspace/symbol", { query: "report" });
    assert.ok(symbols.some(symbol => symbol.name === "report" && ws.relOf(symbol.location.uri) === "src/stats.ts"));
    const graph = await callGraph(ws);
    assert.ok(graph.edges.some(([from, to]) => from === "src/stats.ts#Stats.sum" && to === "src/math.ts#add"));
  } finally {
    await ws.close();
  }
});

test("launchServer rejects pending requests on an invalid frame", async () => {
  const server = launchServer({ command: process.execPath, args: [fakeServer], env: { FAKE_BAD_FRAME: "1" }, timeoutMs: 5000, rootUri: pathToFileURL(workspace).href });
  await assert.rejects(server.request("initialize", { rootUri: pathToFileURL(workspace).href, capabilities: {} }), /Invalid LSP (stream|content length)/);
  await server.close();
});
