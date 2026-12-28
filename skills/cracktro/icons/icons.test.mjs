import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { copyEngineFiles } from "../scaffold.mjs";
import { Graph, msagl } from "../graph/layout.mjs";
import { normalize } from "./refresh.mjs";
import { iconBundle } from "./bundle.mjs";
import catalog from "./catalog.json" with { type: "json" };
import icons from "./registry.js";

test("discovery canonicalizes aliases, searches descriptions and suggests nearby ids", () => {
  assert.equal(icons.resolve("git.pr"), icons.describe("git.pull-request"));
  assert.ok(icons.search("deployment").some(i => i.id === "cd.rollback"));
  assert.ok(icons.list("security").some(i => i.id === "security.firewall"));
  assert.equal(icons.resolve("constructor"), null);
  assert.throws(() => icons.describe("ci.runnr"), /ci.runner/);
  assert.throws(() => icons.tree("ci.runner", { mode: "photo" }), /symbolic, branded or spatial/);
  for (const item of icons.list()) {
    const [, attrs, ...paths] = icons.tree(item.id);
    assert.equal(attrs["aria-label"], item.description);
    assert.ok(paths.length && paths.every(([, path]) => path.d && !path.transform.includes("NaN")), item.id);
    if (item.fallback) assert.deepEqual(icons.tree(item.id, { mode: "symbolic" }).slice(2), icons.tree(item.fallback).slice(2));
  }
});

test("refresh reconstructs only geometry, never XML attributes or external paints", () => {
  assert.deepEqual(normalize('<path onload="bad()" fill="#fff" d="M1 1h1"/>'), [{ d: "M1 1h1", fill: "#fff" }]);
  assert.throws(() => normalize('<path fill="url(remote)" d="M1 1h1"/>'), /Invalid paint/);
  assert.throws(() => normalize('<script/>'), /Unsupported SVG/);
  assert.throws(() => normalize('<path fill="#fff" d="not-a-path"/>'), /Invalid icon path/);
});

test("bundled source notices round-trip without literal script delimiters or line separators", t => {
  const notice = "Example </script>\u2028A & B\u2029";
  const original = catalog.sources.lucide.notice;
  t.after(() => { catalog.sources.lucide.notice = original; });
  catalog.sources.lucide.notice = notice;
  const bundle = iconBundle('"ci.runner"');
  assert.doesNotMatch(bundle, /<\/script>|[\u2028\u2029]/i);
  const [, data] = bundle.match(/\)\((\{.*\}), legacy, grids\);/);
  assert.equal(JSON.parse(data).sources.lucide.notice, notice);
});

test("shared runtime selects only referenced assets and packs in stable order", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-icon-runtime-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const build = source => copyEngineFiles(dir, ["runtime.js"], {}, source);
  const runtime = () => readFileSync(join(dir, "runtime.js"), "utf8");
  build("pr");
  assert.equal(runtime(), readFileSync(new URL("../engine/runtime.js", import.meta.url), "utf8"));
  build('["git.pr", "dev.docker", "git.pull-request"]\n// cracktro-icons: cloud.aws');
  const bundled = runtime();
  assert.deepEqual(build('// cracktro-icons: cloud.aws\n["dev.docker", "git.pr"]'), []);
  assert.equal(iconBundle("const i = data.index;"), "");
  assert.match(bundled, /infra\.container/);
  assert.match(bundled, /cloud\.aws\.s3/);
  assert.doesNotMatch(bundled, /cloud\.azure\.vm|ci\.runner|dev\.react/);
  assert.equal(bundled.split(icons.paths("dev.docker")[0]).length, 2);
  assert.match(iconBundle('icons.list("security")'), /security\.firewall/);
  assert.throws(() => iconBundle("// cracktro-icons: absent"), /Unknown icon pack/);
});

test("badges preserve identity and geometry; packed precomputes invalidate stale presentation data", () => {
  assert.equal(Graph.graphKey({ nodes: [{ id: "x", icon: "pr" }], edges: [] }), "7433b79072151ac2");
  const node = { id: "x", icon: "ci.runner", iconMode: "symbolic" };
  const graph = state => ({ nodes: [{ ...node, state }], edges: [] });
  const plain = Graph.layoutSync(msagl(), graph());
  const badges = new Set();
  for (const state of ["running", "pending", "success", "failure", "blocked", "skipped"]) {
    const layout = Graph.layoutSync(msagl(), graph(state));
    const packed = Graph.decodeLayout(Graph.encodeLayout(layout));
    assert.deepEqual(packed.nodes[0], { ...plain.nodes[0], state });
    assert.ok(Graph.isStale(plain, graph(state)));
    assert.ok(!Graph.isStale(packed, graph(state)));
    const tree = icons.tree(node.icon, { state });
    assert.equal(tree[1]["aria-label"], `Workflow runner: ${state}`);
    assert.equal(tree[2][1].d, icons.paths(node.icon)[0]);
    badges.add(tree.at(-1)[1].d);
  }
  assert.equal(badges.size, 6);
});
