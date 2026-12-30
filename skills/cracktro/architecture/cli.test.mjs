import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { scan } from "./scan.mjs";

const skill = fileURLToPath(new URL("../", import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "c4 tools-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (name, value) => writeFileSync(join(root, name), value);
  function cli(args, { diagram = false, fails = false, readOnly = false } = {}) {
    const entry = diagram ? [join(skill, "diagram/cli.mjs"), "architecture"] : [join(skill, "architecture/cli.mjs")];
    const run = spawnSync(process.execPath, ["--permission", `--allow-fs-read=${skill}`, `--allow-fs-read=${root}`,
      ...readOnly ? [] : [`--allow-fs-write=${root}`], ...entry, ...args], { cwd: root, encoding: "utf8" });
    assert.equal(run.status, fails ? 1 : 0, run.stderr);
    if (fails) assert.equal(run.stdout, "");
    return run;
  }
  return { root, write, cli };
}

test("scan inventories embedded and binary formats without executing source or following links", t => {
  const { root, write, cli } = fixture(t);
  mkdirSync(join(root, "repo/node_modules"), { recursive: true });
  write("repo/node_modules/ignored.dsl", "workspace { }");
  write("repo/architecture.md", "# Architecture\n\n```mermaid\nC4Context\nPerson(a, \"Ada\")\n```\n");
  write("repo/server.js", "throw new Error('not code');\napp.listen(3000);");
  write("repo/.env", "TOKEN=never_read");
  write("repo/chart.vsdx", Buffer.from([80, 75, 0, 8]));
  if (process.platform !== "win32") symlinkSync(root, join(root, "repo/loop"));
  const report = scan(join(root, "repo"));
  assert.deepEqual(report.files.map(f => f.file), ["architecture.md", "chart.vsdx", "server.js"]);
  assert.ok(report.files[0].formats.some(f => f.format === "mermaid-c4" && f.line === 4));
  assert.ok(report.unsupported.includes("visio"));
  assert.ok(report.evidence.some(e => e.kind === "entrypoint" && e.line === 2));
  assert.deepEqual(JSON.parse(cli(["scan", "repo"], { readOnly: true }).stdout), report);
  const args = ["scan", "repo", "--cache", "scratch", "--out", "repo/report.json", "--metrics"];
  cli(args);
  write("repo/server.js", "app.listen(8080)");
  const changed = cli(args);
  assert.equal(JSON.parse(changed.stderr).misses, 1);
  assert.deepEqual(JSON.parse(readFileSync(join(root, "repo/report.json"))).files, report.files);
  assert.match(cli(["scan", "repo", "--cache", "repo/cache"], { fails: true }).stderr, /outside/);
});

test("import, normalize, inspect and compile offline through both entry points", t => {
  const { cli, write, root } = fixture(t);
  write("shop.json", JSON.stringify({ model: { people: [{ id: "user", name: "Customer",
    relationships: [{ id: "buy", sourceId: "user", destinationId: "shop", description: "Buys" }] }],
    softwareSystems: [{ id: "shop", name: "Shop" }] } }));
  const model = cli(["import", "shop.json"], { readOnly: true }).stdout;
  write("model.json", model);
  const parsed = JSON.parse(model);
  assert.equal(parsed.relationships[0].sources[0].file, "shop.json");
  assert.equal(cli(["normalize", "model.json"]).stdout, model);
  const views = JSON.parse(cli(["views", "model.json"]).stdout);
  assert.deepEqual(views, parsed.views);
  const context = views.find(v => v.kind === "context").id;
  const report = JSON.parse(cli(["inspect", "model.json"]).stdout);
  assert.equal(report.byStatus.declared, 1);
  assert.ok(report.views.some(v => v.id === context && v.pages === 1));
  const args = ["compile", "model.json", "--view", context, "--metrics"];
  const plain = cli(args, { readOnly: true });
  const stats = JSON.parse(plain.stderr);
  assert.equal(stats.bytes, Buffer.byteLength(plain.stdout));
  t.diagnostic(`offline compile: ${stats.ms.toFixed(1)} ms, ${stats.bytes} bytes; network, writes and child processes denied`);
  const cached = [...args, "--cache", "scratch"];
  const miss = cli(cached), hit = cli(cached, { diagram: true });
  assert.equal(JSON.parse(miss.stderr).misses, 1);
  assert.equal(JSON.parse(hit.stderr).hits, 1);
  assert.equal(miss.stdout, plain.stdout);
  assert.equal(hit.stdout, plain.stdout);
  assert.ok(JSON.parse(plain.stdout).pages[0].marks.some(m => m.id === "buy"));
  write("final.json", "previous");
  const invalid = cli(["compile", "model.json", "--view", "unknown", "--out", "final.json"], { fails: true });
  assert.match(invalid.stderr, /unknown/);
  assert.equal(readFileSync(join(root, "final.json"), "utf8"), "previous");
});

test("the cache distinguishes a changed tour, selected view and revised model", t => {
  const { cli, write } = fixture(t);
  const model = { version: 1, id: "sample", entities: [{ id: "app", kind: "system", label: "App" }] };
  const tour = { version: 1, model: "sample", views: [{ view: "context", stops: [{ node: "app", caption: "Open" }] }] };
  const args = ["compile", "model.json", "--cache", "scratch"];
  write("model.json", JSON.stringify(model));
  write("tour.json", JSON.stringify(tour));
  const visit = () => JSON.parse(cli([...args, "--tour", "tour.json"]).stdout)[0];
  assert.equal(visit().poses[1].label, "Open");
  tour.views[0].stops[0].caption = "Close";
  write("tour.json", JSON.stringify(tour));
  assert.equal(visit().poses[1].label, "Close");
  model.entities[0].label = "New";
  write("model.json", JSON.stringify(model));
  assert.equal(visit().pages[0].marks.find(m => m.id === "app").label, "New");
  const single = id => JSON.parse(cli([...args, "--view", id]).stdout);
  assert.notEqual(single("context").title, single("landscape").title);
  cli([...args, "--tour", "tour.json", "--view", "context"], { fails: true });
});

test("gallery compiles byte-for-byte without network, subprocesses or write access", t => {
  const { cli } = fixture(t);
  for (const name of ["documented", "partial", "undocumented"]) {
    const dir = join(skill, "architecture/gallery", name);
    const args = ["compile", join(dir, "model.json"), "--tour", join(dir, "tour.json"), "--strict", "--metrics"];
    const first = cli(args, { readOnly: true });
    const second = cli(args, { readOnly: true, diagram: true });
    assert.equal(first.stdout, second.stdout);
    const { ms, bytes } = JSON.parse(first.stderr);
    assert.equal(Buffer.byteLength(first.stdout), bytes);
    t.diagnostic(`${name}: ${ms.toFixed(1)} ms, ${bytes} bytes (offline)`);
  }
});
