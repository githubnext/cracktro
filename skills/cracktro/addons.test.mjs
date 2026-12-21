import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { discoverAddons } from "./addons.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "cracktro-addons-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function put(path) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), "private recipe body");
    return path;
  }
  return { root, put };
}

test("catalog lists qualified paths, including collisions and new kinds, without recipe bodies", t => {
  const { root, put } = fixture(t);
  assert.deepEqual(discoverAddons(root), []);
  const expected = [put(".github/cracktro/addons/skins/dusk.md")];
  for (const host of [".github", ".agents", ".claude"]) {
    const skill = `${host}/skills/stage-kit`;
    put(`${skill}/SKILL.md`);
    for (const kind of ["skins", "strategies", "interactions"]) {
      expected.push(put(`${skill}/cracktro/addons/${kind}/dusk.md`));
    }
  }
  const cli = fileURLToPath(new URL("./addons.mjs", import.meta.url));
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, [cli], { cwd: root, encoding: "utf8" })), expected.sort());
});

test("ignore non-skills, scripts, nested files and linked directories", t => {
  const { root, put } = fixture(t);
  put(".agents/skills/uninstalled/cracktro/addons/skins/example.md");
  put(".github/cracktro/addons/skins/run.js");
  put(".github/cracktro/addons/skins/nested/example.md");
  put("outside/example.md");
  symlinkSync(join(root, "outside"), join(root, ".github/cracktro/addons/strategies"), "junction");
  assert.deepEqual(discoverAddons(root), []);
});
