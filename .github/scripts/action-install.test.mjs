import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { actionSource, findInstalled, stampProvenance } from "./action-install.mjs";
import { skillRelease } from "../../skills/cracktro/release.mjs";

test("actionSource prefers runner context, falls back to the _actions download path", () => {
  assert.deepEqual(actionSource({ repository: "githubnext/cracktro", ref: "v1.2.3", path: "/x" }), { repo: "githubnext/cracktro", ref: "v1.2.3" });
  assert.deepEqual(actionSource({ path: "/home/runner/work/_actions/githubnext/cracktro/v1.2.3" }), { repo: "githubnext/cracktro", ref: "v1.2.3" });
  assert.equal(actionSource({ path: "/home/runner/work/repo/repo" }), null);
});

test("stampProvenance replaces local-path so the installed skill reports the release", () => {
  const text = "---\nname: cracktro\nmetadata:\n    local-path: /tmp/_actions/githubnext/cracktro/v1.2.3/skills/cracktro\nlicense: MIT\n---\n# Body\n";
  const out = stampProvenance(text, { repo: "githubnext/cracktro", ref: "v1.2.3", skill: "cracktro" });
  assert.doesNotMatch(out, /local-path/);
  assert.match(out, /\nlicense: MIT\n---\n# Body\n$/);
  assert.equal(skillRelease(out).tag, "v1.2.3");
  assert.equal(skillRelease(stampProvenance(out, { repo: "githubnext/cracktro", ref: "main", skill: "cracktro" })).tag, null);
});

test("findInstalled matches only skills installed from this source", () => {
  const root = mkdtempSync(join(tmpdir(), "cracktro-action-"));
  try {
    for (const [dir, src] of [[".agents/skills/cracktro", "/src/skills/cracktro"], [".claude/skills/cracktro", "/other/skills/cracktro"]]) {
      mkdirSync(join(root, dir), { recursive: true });
      writeFileSync(join(root, dir, "SKILL.md"), `---\nmetadata:\n    local-path: ${src}\n---\n`);
    }
    assert.deepEqual(findInstalled([root], "cracktro", "/src/skills/cracktro"), [join(root, ".agents/skills/cracktro/SKILL.md")]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
