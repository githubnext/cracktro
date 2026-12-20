import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

test("dispatches a patch release from main and forwards gh's result", {
  skip: process.platform === "win32",
}, (t) => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-release-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "gh"), '#!/bin/sh\nprintf "%s\\n" "$@"\nexit 7\n', { mode: 0o755 });

  const result = spawnSync("sh", [fileURLToPath(new URL("./release-patch.sh", import.meta.url))], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, PATH: `${dir}${delimiter}${process.env.PATH}` },
  });

  assert.ifError(result.error);
  assert.equal(result.status, 7, result.stderr);
  assert.deepEqual(result.stdout.trimEnd().split("\n"), [
    "workflow", "run", "release.yml", "--repo", "githubnext/cracktro",
    "--ref", "main", "--raw-field", "bump=patch",
  ]);
});
