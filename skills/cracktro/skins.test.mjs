import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalizeSkin, readSkins, RUNTIME_FILE, syncRuntime } from "./skins.mjs";

test("runtime.js inlines every engine/skins/*.json skin (run node skills/cracktro/skins.mjs after editing one)", () => {
  const source = readFileSync(RUNTIME_FILE, "utf8");
  assert.equal(syncRuntime(source, readSkins()), source);
});

test("runtime.d.ts types every built-in skin on CracktroDeck.skins", () => {
  const types = readFileSync(new URL("./engine/runtime.d.ts", import.meta.url), "utf8");
  const line = types.match(/readonly skins: Readonly<\{([^}]*)\}>/)[1];
  for (const name of Object.keys(readSkins())) assert.match(line, new RegExp(`(^|[\\s,])"?${name}"?: Readonly<Skin>`), name);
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
