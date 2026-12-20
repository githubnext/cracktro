import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("./fonts.mjs", import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

test("fonts subsets an OFL font to deck characters and preserves licence metadata", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro fonts "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const font = join(dir, "Fixture.woff2");
  copyFileSync(new URL("../engine/fonts/MonaSansVF.woff2", import.meta.url), font);
  writeFileSync(join(dir, "deck.js"), "Ab");
  writeFileSync(join(dir, "slides.md"), " é—\n");
  const result = run(font, "--text", dir);
  if (/fonts\.mjs requires (Python 3|fontTools with Brotli)/.test(result.stderr)) return t.skip(result.stderr.trim());
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /Reserved Font Name/);
  assert.doesNotMatch(result.stderr, /non-OFL|missing/);

  const out = join(dir, "Fixture.subset.woff2");
  assert.equal(readFileSync(out).toString("ascii", 0, 4), "wOF2");
  assert.ok(statSync(out).size < statSync(font).size);
  const tables = execFileSync("python3", ["-m", "fontTools.ttx", "-q", "-t", "cmap", "-t", "name", "-o", "-", out], { encoding: "utf8" });
  const codes = new Set(Array.from(tables.matchAll(/<map code="(0x[\da-f]+)"/gi), m => Number(m[1])));
  for (const ch of "Ab é—") assert.ok(codes.has(ch.codePointAt(0)), ch);
  assert.ok(!codes.has(90), "unused Z removed");
  assert.match(tables, /SIL Open Font License/);

  const text = join(dir, "copy.txt");
  writeFileSync(text, "A\u{1f680}");
  writeFileSync(join(dir, "LICENSE.txt"), "All rights reserved.");
  const other = run(font, "--text", text, "--out", join(dir, "other.woff2"));
  assert.equal(other.status, 0, other.stderr);
  assert.match(other.stderr, /non-OFL/);
  assert.match(other.stderr, /U\+1F680/);

  const original = readFileSync(font);
  const overwrite = run(font, "--text", text, "--out", font);
  assert.notEqual(overwrite.status, 0);
  assert.deepEqual(readFileSync(font), original);
});
