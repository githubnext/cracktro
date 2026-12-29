import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { migrateData } from "./migrate-data.mjs";
import { parseLegacyData, renderData, renderLegacyData } from "./build/data.js";
import { checkImages, renderImages } from "./build/images.js";

test("migrates literal metadata without executing it and keeps independent slides on separate lines", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-data-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "voice"));
  const captions = { scripts: { a: ["first"], b: ["second"] }, reading: { a: { heading: "A" }, b: { heading: "B" } } };
  const voice = { version: 1, config: "x", slides: { a: ["123", 1], b: ["456", 2] } };
  writeFileSync(join(dir, "captions.js"), renderLegacyData("CracktroCaptions", captions));
  writeFileSync(join(dir, "voice/index.js"), renderLegacyData("CracktroVoice", voice));
  assert.equal(migrateData({ deck: dir }).length, 2);
  assert.ok(existsSync(join(dir, "captions.js")), "dry run never changes files");
  migrateData({ deck: dir, write: true });
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "captions.json"), "utf8")), captions);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "voice/index.json"), "utf8")), voice);
  assert.equal(existsSync(join(dir, "captions.js")), false);
  assert.equal(existsSync(join(dir, "voice/index.js")), false);
  const lines = renderData(captions).split("\n");
  assert.ok(lines.some(line => line.includes('"a": ["first"]')));
  assert.ok(lines.some(line => line.includes('"b": ["second"]')));
  assert.equal(migrateData({ deck: dir, write: true }).length, 0);
});

test("refuses conflicting or executable legacy input before writing any file", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-data-invalid-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "captions.js"), renderLegacyData("CracktroCaptions", { scripts: {}, reading: {} }));
  writeFileSync(join(dir, "reading.js"), 'window.CracktroReading = {}; globalThis.migrationRan = true;\n');
  assert.throws(() => migrateData({ deck: dir, write: true }));
  assert.equal(globalThis.migrationRan, undefined);
  assert.equal(existsSync(join(dir, "captions.json")), false);
  writeFileSync(join(dir, "reading.js"), renderLegacyData("CracktroReading", {}));
  writeFileSync(join(dir, "captions.json"), '{"scripts":{"other":[]},"reading":{}}');
  assert.throws(() => migrateData({ deck: dir, write: true }), /existing data differs/);
  assert.equal(existsSync(join(dir, "captions.js")), true);
  assert.throws(() => parseLegacyData("window.CracktroVoice = {}; run();", "CracktroVoice"));
});

test("migrates image projections only when they match the validated provenance manifest", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-data-images-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(new URL("./images/examples/images.json", import.meta.url), join(dir, "images.json"));
  cpSync(new URL("./images/examples/assets", import.meta.url), join(dir, "assets"), { recursive: true });
  const original = readFileSync(join(dir, "images.json"), "utf8");
  writeFileSync(join(dir, "images.js"), renderLegacyData("CracktroImages", { assets: [] }));
  assert.throws(() => migrateData({ deck: dir, write: true }), /differs/);
  assert.equal(existsSync(join(dir, "images.js")), true);
  writeFileSync(join(dir, "images.js"), renderImages(checkImages(dir)));
  migrateData({ deck: dir, write: true });
  assert.equal(existsSync(join(dir, "images.js")), false);
  assert.equal(readFileSync(join(dir, "images.json"), "utf8"), original);
});

test("independent slide edits merge without conflicts in generated JSON", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-data-merge-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const base = { scripts: { a: ["old A"], b: ["old B"], c: ["old C"] },
    reading: { a: { heading: "A" }, b: { heading: "B" }, c: { heading: "C" } } };
  const one = structuredClone(base), two = structuredClone(base);
  one.scripts.a = ["new A"];
  two.scripts.c = ["new C"];
  for (const [file, value] of [["base", base], ["one", one], ["two", two]])
    writeFileSync(join(dir, file), renderData(value));
  const merge = spawnSync("git", ["merge-file", "-p", join(dir, "one"), join(dir, "base"), join(dir, "two")], { encoding: "utf8" });
  assert.equal(merge.status, 0, merge.stderr);
  assert.deepEqual(JSON.parse(merge.stdout).scripts, { a: ["new A"], b: ["old B"], c: ["new C"] });
});
