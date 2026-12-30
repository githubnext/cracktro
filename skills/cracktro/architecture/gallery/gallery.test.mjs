import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { c4Gallery } from "../../diagram/gallery.mjs";
import { importSource } from "../importers.mjs";
import { scan } from "../scan.mjs";

test("the three repositories supply different starting points, never their own reconstruction", () => {
  for (const [name, expected] of [["documented", ["c4-plantuml"]], ["partial", ["mermaid-c4"]], ["undocumented", []]]) {
    const dir = new URL(`./${name}/`, import.meta.url);
    const repo = new URL("repo/", dir);
    const { files, registry, evidence } = scan(fileURLToPath(repo));
    const importable = new Set(registry.filter(item => item.capabilities.import).map(item => item.id));
    const inputs = files.flatMap(({ file, formats }) => formats.filter(m => importable.has(m.format))
      .map(({ format }) => ({ file, format })));
    assert.deepEqual(inputs.map(input => input.format), expected);
    if (name === "partial") assert.deepEqual(evidence.filter(e => e.kind === "callsite").map(e => [e.file, e.target]),
      [["kitchen.js", "orders"], ["till.js", "orders"]]);
    if (!expected.length) assert.ok(evidence.some(item => item.kind === "import" && item.file === "save.js"));
    const model = JSON.parse(readFileSync(new URL("model.json", dir), "utf8"));
    const imported = inputs.flatMap(({ file, format }) =>
      importSource(file, readFileSync(new URL(file, repo), "utf8"), format).relationships);
    const hop = ({ from, label, to }) => [from, label, to];
    assert.deepEqual(model.relationships.filter(r => r.status === "declared").map(hop), imported.map(hop));
    for (const item of [...model.entities, ...model.relationships]) {
      assert.ok(item.sources.length, item.id);
      for (const { file, line } of item.sources) {
        assert.ok(files.some(f => f.file === file), file);
        assert.ok(readFileSync(new URL(file, repo), "utf8").split("\n")[line - 1]?.trim(), `${file}:${line}`);
      }
    }
  }
});

test("the browser gallery carries reviewed routes, ordered handoffs and a reversible failure reveal", () => {
  const stories = JSON.parse(JSON.stringify(c4Gallery()));
  const byId = Object.fromEntries(stories.map(({ id, scenes }) => [id, scenes]));
  const [context, containers] = byId["c4-documented"];
  assert.deepEqual(context.poses.at(-1).beam, ["check", "read"]);
  assert.deepEqual(containers.poses[1].beam, ["access", "depth"]);
  const [, handoff] = byId["c4-partial"];
  assert.equal(handoff.family, "sequence");
  assert.deepEqual(handoff.poses.slice(1).map(p => p.hot), [["publish"], ["deliver"], ["print"]]);
  const [components, code] = byId["c4-undocumented"];
  assert.ok(components.poses[0].hidden.includes("drafts"));
  assert.ok(!components.poses.at(-1).hidden.includes("drafts"));
  assert.deepEqual(components.poses.at(-1).trace, ["fallback"]);
  assert.deepEqual(code.poses.at(-1).focus, ["memory"]);
});
