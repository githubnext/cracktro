import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const guide = readFileSync(new URL("./README.md", import.meta.url), "utf8");
const discovery = guide.match(/```bash\n([\s\S]*?)```/)[1]
  .replace(/^export SKILL_DIR=.*\n/m, "");
const syntaxCheck = readFileSync(new URL("./daily-improvers.md", import.meta.url), "utf8")
  .match(/`(node --check [^`]+)`/)[1];

for (const layout of [
  { name: "standalone", deck: "talk deck", serve: ".", slides: ".github/narration.md" },
  { name: "nested static host", deck: "website/static files/tour", serve: "website/static files", slides: "website/static files/tour/slides.md" },
]) {
  test(`refresh discovery and syntax command use the active skill and ${layout.name} layout`, t => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "cracktro-refresh-paths-")));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const skill = join(root, "active skill's $files", "cracktro");
    // Skip fixtures: other tests create and delete transient hosts there concurrently.
    const build = fileURLToPath(new URL("../build/", import.meta.url));
    cpSync(build, join(skill, "build"), {
      recursive: true,
      filter: src => !/^fixtures([\\/]|$)|\.test\.mjs$/.test(relative(build, src)),
    });
    mkdirSync(join(skill, ".github"));
    writeFileSync(join(skill, ".github/cracktro.md"), "---\ndeck: wrong-deck\nserve: .\n---\n");
    const host = join(root, "host checkout");
    mkdirSync(join(host, ".github"), { recursive: true });
    mkdirSync(join(host, layout.deck), { recursive: true });
    writeFileSync(join(host, ".github/cracktro.md"),
      `---\r\ndeck: "${layout.deck}"\r\nserve: "${layout.serve}"\r\nslides: "${layout.slides}"\r\n---\r\n`);
    writeFileSync(join(host, layout.deck, "deck.js"), "const slide = 'hello';\n");
    const result = spawnSync("bash", ["-eu", "-c",
      `${discovery}\n${syntaxCheck}\nprintf '%s\\n' "$DECK_DIR" "$SLIDES_FILE"`], {
      cwd: host,
      encoding: "utf8",
      env: { ...process.env, SKILL_DIR: skill },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.stdout.trimEnd().split("\n"), [
      join(host, layout.deck), join(host, layout.slides),
    ]);

    rmSync(join(host, ".github/cracktro.md"));
    const missing = spawnSync("bash", ["-eu", "-c", discovery], {
      cwd: host,
      encoding: "utf8",
      env: { ...process.env, SKILL_DIR: skill },
    });
    assert.notEqual(missing.status, 0, "missing host layout must not fall back to the skill's layout");
    assert.match(missing.stderr, /cracktro\.md/);
  });
}
