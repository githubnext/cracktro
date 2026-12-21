import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { test } from "node:test";
import { stagePagesDemos } from "./pages-demos.mjs";

test("the Pages demo reuses the site's runtime and ships its slide scripts", async t => {
  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-demos-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await writeFile(join(site, "runtime.js"), "// Site runtime");
  await stagePagesDemos(site);
  const index = pathToFileURL(join(site, "demos", "onnx-webgpu", "index.html"));
  const html = await readFile(index, "utf8");
  const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(([, src]) => new URL(src, index));
  assert.equal(fileURLToPath(scripts[0]), join(site, "runtime.js"));
  assert.ok(scripts.some(url => url.pathname.endsWith("/deck/int4-verification.js")));
  for (const script of scripts) assert.ok((await readFile(script, "utf8")).length);
  assert.match(html, /https:\/\/githubnext\.github\.io\/cracktro\/demos\/onnx-webgpu\/#title/);
});
