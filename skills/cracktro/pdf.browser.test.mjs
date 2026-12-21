import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadPlaywright } from "./verify/shoot.mjs";

test("PDF CLI renders every slide and preserves the last export on failure", async t => {
  try { await loadPlaywright(); }
  catch (error) { return t.skip(error.message); }
  const cwd = mkdtempSync(join(tmpdir(), "cracktro-pdf-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet"], { cwd });
  const run = (script, ...args) => execFileSync(process.execPath,
    [fileURLToPath(new URL(script, import.meta.url)), "--dir", "my talk", ...args],
    { cwd, encoding: "utf8", stdio: "pipe", timeout: 60000 });
  run("./scaffold.mjs", "--minimal", "--title", "PDF example");
  const pdf = join(cwd, "my talk", "slides.pdf");
  assert.equal(run("./pdf.mjs").trim(), pdf);
  const bytes = readFileSync(pdf);
  const document = bytes.toString("latin1");
  assert.match(document, /^%PDF-[\s\S]*\/Type \/Pages .*\/Count 4\b/);
  const resources = document.match(/\/Font << \/MonaSans \d+ 0 R \/MonaspaceNeon \d+ 0 R >>/g);
  assert.equal(resources?.length, 4);
  assert.equal(new Set(resources).size, 1, "all pages share both embedded fonts");
  assert.equal(document.match(/\/FontFile2 \d+ 0 R/g)?.length, 2);
  rmSync(join(cwd, "my talk/fonts/MonaSansVF.pdf.json"));
  assert.throws(() => run("./pdf.mjs"), /could not embed MonaSans/);
  assert.deepEqual(readFileSync(pdf), bytes);
  rmSync(join(cwd, "my talk", "pdf.js"));
  assert.throws(() => run("./pdf.mjs"), /could not load pdf\.js/);
  assert.deepEqual(readFileSync(pdf), bytes);
});
