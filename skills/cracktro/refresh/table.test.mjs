import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readTable } from "./table.mjs";

const CLI = fileURLToPath(new URL("./table.mjs", import.meta.url));
const fixture = t => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-table-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (file, text) => writeFileSync(join(root, file), text);
  const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: root, encoding: "utf8" });
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  return { root, write, run, git };
};

test("table --table 2 reads the second Markdown table and pins the source file", t => {
  const f = fixture(t);
  f.git("init", "-q");
  f.write("two runs.md", [
    "| Item | Count |", "| --- | --- |", "| first | 1 |", "| - | - |", "",
    "```md", "Example | Value", "--- | ---", "skip | 99", "```", "",
    "Item | Count | Note", ":--- | ---: | :---:", "a\\|b | 02 |  ", "next | 3 | 5%", "", "End.",
  ].join("\r\n"));
  f.git("add", "two runs.md");
  f.git("-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-qm", "base");
  const result = f.run("two runs.md", "--table", "2");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    source: { file: "two runs.md", commit: f.git("rev-parse", "HEAD"), table: 2, rowCount: 2 },
    rows: [{ Item: "a|b", Count: "02", Note: "" }, { Item: "next", Count: "3", Note: "5%" }],
  });
  const missing = f.run("two runs.md", "--table", "3");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /table 3 not found/);
});

test("TSV groups preserve empty cells, matching columns and both inputs without inventing a pin", t => {
  const f = fixture(t);
  f.git("init", "-q");
  f.write("before.tsv", "\uFEFFid\tkind\tms\r\n01\tcpu\t3\r\n02\tcpu\t\r\n");
  f.write("after.tsv", "id\tms\n02\t4\n01\t1\n");
  const result = f.run("before.tsv", "--group-by", "kind", "--join", "after.tsv:id");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /no matching commit/);
  const { source, groupBy, rows } = JSON.parse(result.stdout);
  assert.equal(source.commit, null);
  assert.deepEqual(source.join, { file: "after.tsv", commit: null, table: 1, rowCount: 2, column: "id" });
  assert.equal(groupBy, "kind");
  assert.deepEqual(rows.cpu, [
    { id: "01", kind: "cpu", ms: "3", joined: { id: "01", ms: "1" } },
    { id: "02", kind: "cpu", ms: "", joined: { id: "02", ms: "4" } },
  ]);
});

test("readTable rejects ambiguous headers, ragged rows and lossy joins", t => {
  const { root, write } = fixture(t);
  const read = options => readTable("one.tsv", { root, ...options });
  write("one.tsv", "id\tid\na\tb\n");
  assert.throws(() => read(), /unique column names/);
  write("one.tsv", "id\tms\na\n");
  assert.throws(() => read(), /row 1 has 1 cells/);
  write("one.tsv", "id\tms\na\t2\n");
  assert.throws(() => read({ groupBy: "missing" }), /Missing group column/);
  write("two.tsv", "id\tms\na\t1\na\t2\n");
  assert.throws(() => read({ join: "two.tsv:id" }), /unique, non-empty id/);
  write("two.tsv", "id\tms\nb\t1\n");
  assert.throws(() => read({ join: "two.tsv:id" }), /No matching id/);
});
