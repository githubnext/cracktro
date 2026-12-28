import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { classicBrandGridScripts, upgradeBrandGridScripts } from "./upgrade.mjs";

function deck(t) {
  const dir = mkdtempSync(join(tmpdir(), "cracktro brand grid "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = readFileSync(new URL("../engine/brand-grid.js", import.meta.url));
  writeFileSync(join(dir, "brand-grid.js"), source);
  return dir;
}

test("lint only classic tags for the shipped ESM Brand Grid", t => {
  const dir = deck(t);
  const html = `<!-- <script src="./brand-grid.js"></script> -->
<script defer src="./other.js"></script>
<script defer src="./brand-grid.js?local=1"></script>
<script type="module" src="./brand-grid.js"></script>`;
  const findings = classicBrandGridScripts(dir, html);
  assert.deepEqual(findings.map(({ line, src }) => ({ line, src })), [
    { line: 3, src: "./brand-grid.js?local=1" },
  ]);
});

test("custom Brand Grid implementations and data attributes are not treated as script attributes", t => {
  const dir = deck(t);
  writeFileSync(join(dir, "brand-grid.js"), "window.CracktroBrandGrid = { custom: true };");
  const html = '<script data-src="./brand-grid.js" defer src="./custom.js"></script>\n' +
    '<script type="module" src="./brand-grid.js"></script>';
  assert.deepEqual(classicBrandGridScripts(dir, html), []);
});

test("codemod adds module type only to matching Brand Grid tags and is idempotent", t => {
  const dir = deck(t);
  const original = `<!-- <script src="./brand-grid.js"></script> -->
<script defer src="./brand-grid.js"></script>
<script type='text/javascript' src="./brand-grid.js"></script>
<script defer src="./custom.js"></script>`;
  writeFileSync(join(dir, "index.html"), original);
  writeFileSync(join(dir, "custom.js"), "window.CustomBrandGrid = {};");

  assert.equal(upgradeBrandGridScripts(dir).length, 2);
  assert.deepEqual(upgradeBrandGridScripts(dir, { write: true }).map(({ src }) => src), [
    "./brand-grid.js", "./brand-grid.js",
  ]);
  const migrated = readFileSync(join(dir, "index.html"), "utf8");
  assert.equal(migrated, `<!-- <script src="./brand-grid.js"></script> -->
<script type="module" defer src="./brand-grid.js"></script>
<script type='module' src="./brand-grid.js"></script>
<script defer src="./custom.js"></script>`);
  assert.deepEqual(upgradeBrandGridScripts(dir), []);
});

test("CLI reports findings without writing and only applies them with --write", t => {
  const dir = deck(t);
  const index = join(dir, "index.html");
  writeFileSync(index, '<script defer src="./brand-grid.js"></script>');
  const cli = fileURLToPath(new URL("./upgrade.mjs", import.meta.url));
  const lint = spawnSync(process.execPath, [cli, dir], { encoding: "utf8" });
  assert.equal(lint.status, 1, lint.stderr);
  assert.match(lint.stdout, /index\.html:1: .*type="module"/);
  assert.equal(readFileSync(index, "utf8"), '<script defer src="./brand-grid.js"></script>');

  const fix = spawnSync(process.execPath, [cli, "--write", dir], { encoding: "utf8" });
  assert.equal(fix.status, 0, fix.stderr);
  assert.match(readFileSync(index, "utf8"), /<script type="module" defer src/);
});
