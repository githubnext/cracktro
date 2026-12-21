import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { test } from "node:test";
import { stagePagesDemos } from "./pages-demos.mjs";

test("Pages demos reuse the site's runtime and ship their slide scripts and evidence", async t => {
  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-demos-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await writeFile(join(site, "runtime.js"), "// Site runtime");
  await stagePagesDemos(site);
  for (const [demo, slide] of [["onnx-webgpu", "int4-verification"], ["tokengeist", "trace-lab"]]) {
    const index = pathToFileURL(join(site, "demos", demo, "index.html"));
    const html = await readFile(index, "utf8");
    const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(([, src]) => new URL(src, index));
    assert.equal(fileURLToPath(scripts[0]), join(site, "runtime.js"));
    assert.ok(scripts.some(url => url.pathname.endsWith(`/deck/${slide}.js`)));
    for (const script of scripts) assert.ok((await readFile(script, "utf8")).length);
    assert.ok(html.includes(`https://githubnext.github.io/cracktro/demos/${demo}/#title`));
  }
  const tokengeist = join(site, "demos", "tokengeist");
  for (let figure = 1; figure <= 16; figure++) {
    assert.ok((await readFile(join(tokengeist, "figures", `figure-${figure}.png`))).length);
  }
  assert.match(await readFile(join(tokengeist, "figures", "ATTRIBUTION.md"), "utf8"), /creativecommons\.org\/licenses\/by\/4\.0/);
  assert.match(await readFile(join(tokengeist, "bibliography.csl.json"), "utf8"), /2607\.22610v2/);
  assert.match(await readFile(join(tokengeist, "slides", "trace-lab.md"), "utf8"), /cutoff/i);
});
