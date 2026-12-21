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
  assert.match(bytes.toString("latin1"), /^%PDF-[\s\S]*\/Type \/Pages .*\/Count 4\b/);
  rmSync(join(cwd, "my talk", "pdf.js"));
  assert.throws(() => run("./pdf.mjs"), /could not load pdf\.js/);
  assert.deepEqual(readFileSync(pdf), bytes);
});
