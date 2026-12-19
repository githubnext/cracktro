import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalizeSkin, readSkins } from "./skins.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("the runtime and its types name exactly the engine/skins/*.json skins", () => {
  const names = Object.keys(readSkins());
  const runtime = JSON.parse(read("./engine/runtime.js").match(/const BUILTIN_SKIN_NAMES = (\[[^\]]*\]);/)[1]);
  assert.deepEqual([...runtime].sort(), names);
  const union = read("./engine/runtime.d.ts").match(/type BuiltinSkinName = ([^;]+);/)[1];
  assert.deepEqual(union.split("|").map(name => JSON.parse(name.trim())).sort(), names);
});

test("a skin file drops $ keys, joins css lines and rejects shapes the runtime ignores", () => {
  assert.deepEqual(normalizeSkin("paper-2", { $comment: "notes", title: "Paper", css: ["a { b: c; }", "d { e: f; }"] }), { title: "Paper", css: "a { b: c; }\nd { e: f; }" });
  assert.throws(() => normalizeSkin("Paper", {}), /kebab-case/);
  assert.throws(() => normalizeSkin("paper", { colour: {} }), /unknown key "colour"/);
  assert.throws(() => normalizeSkin("paper", { scheme: "auto" }), /scheme must be "dark" or "light"/);
  assert.throws(() => normalizeSkin("paper", { light: { light: true } }), /skins never change it/);
  assert.throws(() => normalizeSkin("paper", { bands: { intro: { base: "#fff" } } }), /bands\.intro\.base must be \[r, g, b\]/);
  assert.throws(() => normalizeSkin("paper", { loader: { "--bg": "#fff" } }), /must start with --ld-/);
  const dir = mkdtempSync(join(tmpdir(), "cracktro-skins-"));
  try {
    writeFileSync(join(dir, "broken.json"), "{ title: 'x' }");
    assert.throws(() => readSkins(dir), /^Error: broken\.json: /);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
