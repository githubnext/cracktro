import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { test } from "node:test";
import { runtimeRelease, stampRuntime } from "../../skills/cracktro/release.mjs";
import { buildRuntimeBundle, MANIFEST, RUNTIME_FILES } from "./runtime-bundle.mjs";

const sha256 = data => createHash("sha256").update(data).digest("hex");
const walk = dir => readdirSync(dir, { withFileTypes: true, recursive: true })
  .filter(entry => entry.isFile())
  .map(entry => relative(dir, join(entry.parentPath, entry.name)))
  .sort();

test("unpacks with system tar into the deck layout, matching sources and the manifest", t => {
  const bundle = buildRuntimeBundle("v1.2.3");
  const dir = mkdtempSync(join(tmpdir(), "cracktro-runtime-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const archive = join(dir, bundle.name);
  execFileSync("sh", ["-c", 'cat > "$1" && tar -xzf "$1" -C "$2" && rm "$1"', "sh", archive, dir], { input: bundle.archive });

  const expected = [...RUNTIME_FILES.map(([path]) => path), MANIFEST].sort();
  assert.deepEqual(walk(dir), expected);
  for (const path of ["runtime.js", "runtime.d.ts", "pdf.js", "brand-grid.js", "sim.js", "shaders.js", "fonts/MonaSansVF.woff2", "assets/avatars/mona.jpg", "LICENSE"]) {
    assert.ok(expected.includes(path), path);
  }
  for (const file of ["universe-mona.webp", "mona-full.png", "LICENSE.txt"]) {
    assert.ok(expected.includes(`assets/github-skin/${file}`), file);
  }

  assert.equal(runtimeRelease(readFileSync(RUNTIME_FILES.find(([path]) => path === "runtime.js")[1], "utf8")), null);
  assert.deepEqual(runtimeRelease(readFileSync(join(dir, "runtime.js"), "utf8")), { repo: "githubnext/cracktro", tag: "v1.2.3" });

  const manifest = JSON.parse(readFileSync(join(dir, MANIFEST), "utf8"));
  assert.equal(manifest.version, "1.2.3");
  assert.deepEqual(manifest.files.map(file => file.path), RUNTIME_FILES.map(([path]) => path));
  for (const [path, source] of RUNTIME_FILES) {
    const data = readFileSync(join(dir, path));
    const expected = path === "runtime.js" ? Buffer.from(stampRuntime(readFileSync(source, "utf8"), "v1.2.3")) : readFileSync(source);
    assert.deepEqual(data, expected, path);
    assert.deepEqual(manifest.files.find(file => file.path === path), { path, size: data.length, sha256: sha256(data) });
  }
});

test("is reproducible and checksummed in sha256sum format", () => {
  const a = buildRuntimeBundle("v0.0.4", { mtime: 1700000000 });
  const b = buildRuntimeBundle("v0.0.4", { mtime: 1700000000 });
  assert.deepEqual(a.archive, b.archive);
  assert.equal(a.checksums, `${sha256(a.archive)}  cracktro-runtime-v0.0.4.tar.gz\n`);
});

test("rejects tags that are not stable semantic versions", () => {
  for (const tag of ["1.2.3", "v1.2", "v1.2.3-rc.1", "v01.2.3"]) {
    assert.throws(() => buildRuntimeBundle(tag), /vMAJOR\.MINOR\.PATCH/);
  }
});
