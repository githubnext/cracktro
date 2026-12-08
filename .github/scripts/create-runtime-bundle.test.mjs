import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { createRuntimeArchive, RUNTIME_BUNDLE_FILES } from "./create-runtime-bundle.mjs";

test("creates a versioned runtime-only archive with a matching SHA-256 digest", () => {
  const tag = "v999999.999999.999999";
  const { archive, archiveName, digest } = createRuntimeArchive(tag);
  const listing = spawnSync("tar", ["-tzf", "-"], { input: archive, encoding: "utf8" });
  assert.equal(listing.status, 0, listing.stderr);
  const members = listing.stdout.trim().split("\n").sort();
  const prefix = `cracktro-runtime-${tag}/`;
  assert.deepEqual(
    members,
    [
      "LICENSES/cracktro.txt",
      "LICENSES/repository.txt",
      ...RUNTIME_BUNDLE_FILES.filter(file => file.startsWith("skills/cracktro/engine/")).map(file =>
        file.replace("skills/cracktro/engine/", "engine/")
      ),
    ]
      .map(file => prefix + file)
      .sort()
  );
  assert.ok(members.includes(`${prefix}engine/runtime.d.ts`));
  assert.ok(members.includes(`${prefix}engine/pdf.js`));
  assert.ok(members.includes(`${prefix}engine/brand-grid.js`));
  assert.ok(members.includes(`${prefix}engine/assets/avatars/mona.jpg`));
  assert.ok(members.includes(`${prefix}engine/fonts/MonaSans-LICENSE.txt`));
  assert.equal(archiveName, `cracktro-runtime-${tag}.tar.gz`);
  assert.equal(digest, createHash("sha256").update(archive).digest("hex"));
});

test("rejects non-stable or malformed release tags", () => {
  for (const tag of ["1.2.3", "v1.2", "v1.2.3-rc.1", "v01.2.3"]) {
    assert.throws(() => createRuntimeArchive(tag), /expected vMAJOR\.MINOR\.PATCH/);
  }
});

test("release workflow builds and attaches the versioned archive and checksum", () => {
  const workflow = readFileSync(new URL("../workflows/release.yml", import.meta.url), "utf8");
  assert.match(workflow, /node \.github\/scripts\/create-runtime-bundle\.mjs "\$TAG"/);
  assert.match(workflow, /dist\/releases\/cracktro-runtime-\$\{TAG\}\.tar\.gz/);
  assert.match(workflow, /dist\/releases\/cracktro-runtime-\$\{TAG\}\.tar\.gz\.sha256/);
});
