import { existsSync } from "node:fs";
import { access, cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { test } from "node:test";
import { stagePages, stagePagesDemos } from "./pages-demos.mjs";
import { checkImages, imageInfo, renderImages } from "../../skills/cracktro/build/images.js";
import { checkOntologyAssets } from "../../skills/cracktro/build/ontology.js";
import { CORE_ENGINE, readLayout, starterIndex } from "../../skills/cracktro/scaffold.mjs";
import { paperInputFingerprint } from "../../skills/cracktro/paper/finish.mjs";
import { startPreview } from "../../skills/cracktro/serve.mjs";

test("gallery authoring previews serve the shared runtime at the deck's script URL", async () => {
  const root = new URL("../../demos/", import.meta.url);
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const { name } = entry;
    const cwd = fileURLToPath(new URL(`${name}/`, root));
    assert.deepEqual(CORE_ENGINE.filter(file => existsSync(join(cwd, file))), [], name);
    const { server, url } = await startPreview({ cwd, port: 0, log() {} });
    try {
      const page = await fetch(url);
      assert.equal(page.status, 200, name);
      const html = await page.text();
      const scripts = [...html.matchAll(/<script\b[^>]*src="(\.\.\/\.\.\/demo\/[^"]+\.js)"/g)].map(match => match[1]);
      assert.equal(scripts[0], "../../demo/runtime.js", name);
      for (const src of scripts) {
        const script = await fetch(new URL(src, url));
        await script.arrayBuffer();
        assert.equal(script.status, 200, `${name}: ${src}`);
      }
    } finally {
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  }
});

test("Pages serves a distinct 1200x630 card at each published deck's advertised URL", async t => {
  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-cards-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  const demoLayout = readLayout(await readFile(new URL("../../demos/the-last-chlorine/.github/cracktro.md", import.meta.url), "utf8"));
  const demoHtml = await readFile(new URL("../../demos/the-last-chlorine/index.html", import.meta.url), "utf8");
  assert.ok(demoHtml.includes(`<link rel="canonical" href="${demoLayout.url}">`));
  assert.ok(demoHtml.includes(`property="og:image" content="${demoLayout["social-image"]}"`));
  assert.ok(demoHtml.includes(`property="og:image:alt" content="${demoLayout["social-image-alt"]}"`));
  const jsonLd = demoHtml.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
  assert.ok(jsonLd);
  assert.equal(JSON.parse(jsonLd[1]).url, demoLayout.url);
  const layout = readLayout(await readFile(new URL("../cracktro.md", import.meta.url), "utf8"));
  await writeFile(join(site, "runtime.js"), "// Site runtime");
  await writeFile(join(site, "index.html"), starterIndex("Cracktro", undefined, undefined, layout.url, [], "auto", false, layout));
  await stagePages(site);
  checkOntologyAssets(site);
  assert.match(await readFile(join(site, "index.html"), "utf8"), /<meta name="cracktro-checkpoints" content="on">/);
  assert.ok(existsSync(join(site, "checkpoint.js")));
  const cards = [];
  for (const path of ["", "demos/attention/", "demos/cyp2d6/", "demos/gan/", "demos/llguidance/", "demos/low-power-cmos/", "demos/ocean-carbon/", "demos/onnx-webgpu/", "demos/odyssey/", "demos/path-dependence/", "demos/self-determination/", "demos/the-last-chlorine/", "demos/tokengeist/", "demos/wanninkhof/", "demos/waterloo/"]) {
    const html = await readFile(join(site, path, "index.html"), "utf8");
    const ontology = html.match(/<template id="cracktro-ontology">(.*?)<\/template>/);
    if (ontology) {
      const graph = JSON.parse(ontology[1]);
      const snapshot = JSON.parse(await readFile(new URL(`../../${path}.github/cracktro-ontology.json`, import.meta.url), "utf8"));
      assert.deepEqual(graph.nodes.map(n => [n.id, n.slides, n.refs]), snapshot.nodes.map(n => [n.id, n.slides, n.refs || []]), path);
      assert.deepEqual(graph.edges, snapshot.edges.map(({ source, target, type }) => ({ source, target, label: type })), path);
    }
    const image = `https://githubnext.github.io/cracktro/${path}og.png`;
    assert.ok(html.includes(`property="og:image" content="${image}"`), path);
    assert.ok(html.includes(`name="twitter:image" content="${image}"`), path);
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.match(html, /property="og:image:alt" content="[^"]+"/);
    assert.match(html, /id="cracktro-loader"[^>]*>\s*<img class="ld-thumbnail" src="\.\/og.png"/);
    cards.push(await readFile(join(site, path, "og.png")));
  }
  for (const variant of ["minimal", "light"]) {
    cards.push(await readFile(new URL(`../../skills/cracktro/starter/${variant}/og.png`, import.meta.url)));
  }
  for (const [i, card] of cards.entries()) {
    assert.deepEqual(imageInfo(card), { format: "png", width: 1200, height: 630 });
    assert.ok(!cards.slice(0, i).some(other => other.equals(card)), "cards should be deck-specific");
  }
});

test("Pages demos reuse the site's runtime and ship their slide scripts and evidence", async t => {
  const site = await mkdtemp(join(tmpdir(), "cracktro-pages-demos-"));
  t.after(() => rm(site, { recursive: true, force: true }));
  await writeFile(join(site, "runtime.js"), "// Site runtime");
  await stagePagesDemos(site);
  for (const [demo, slide] of [["attention", "title"], ["cyp2d6", "core-alleles"], ["gan", "balance-the-mix"], ["llguidance", "derivative-lab"], ["low-power-cmos", "square-law"], ["ocean-carbon", "carbon-lab"], ["onnx-webgpu", "int4-verification"], ["odyssey", "contention"], ["path-dependence", "urn-lab"], ["self-determination", "reason-map"], ["the-last-chlorine", "title"], ["tokengeist", "trace-lab"], ["wanninkhof", "gust-lab"], ["waterloo", "the-hill-is-a-trap"]]) {
    const index = pathToFileURL(join(site, "demos", demo, "index.html"));
    const html = await readFile(index, "utf8");
    const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(([, src]) => new URL(src, index));
    assert.equal(fileURLToPath(scripts[0]), join(site, "runtime.js"));
    assert.ok(scripts.some(url => url.pathname.endsWith(`/deck/${slide}.js`)));
    for (const script of scripts) assert.ok((await readFile(script, "utf8")).length);
    assert.ok(html.includes(`https://githubnext.github.io/cracktro/demos/${demo}/#title`));
  }
  assert.equal(await readFile(join(site, "demos/llguidance/replay.py"), "utf8"),
    await readFile(new URL("../../demos/llguidance/replay.py", import.meta.url), "utf8"));
  const waterloo = await readFile(join(site, "demos/waterloo/index.html"), "utf8");
  assert.match(waterloo, /type="module" src="\.\.\/\.\.\/voxels\.js"/);
  assert.match(waterloo, /src="\.\/scenes\.js"/);
  assert.match(waterloo, /src="\.\/images\.js"/);
  const plates = checkImages(join(site, "demos/waterloo"));
  assert.ok(plates.assets.length);
  assert.equal(await readFile(join(site, "demos/waterloo/images.js"), "utf8"), renderImages(plates));
  await assert.rejects(access(join(site, "scenes.js")), { code: "ENOENT" });
  for (const file of ["voxels.js", "cracktro3d.js", "voxel-worker.js", "voxel-bricks.js", "assets/voxels/raycast.frag", "demos/waterloo/chapters.svg"])
    await access(join(site, file));
  const cyp2d6 = join(site, "demos", "cyp2d6");
  await assert.rejects(access(join(cyp2d6, ".github", "cracktro-generation.jsonl")), { code: "ENOENT" });
  assert.match(await readFile(join(cyp2d6, "bibliography.bib"), "utf8"), /10\.1002\/cpt\.1643/);
  await access(join(cyp2d6, "references", "nofziger-2020.json"));
  await access(join(cyp2d6, "slides", "core-alleles.md"));
  const tokengeist = join(site, "demos", "tokengeist");
  for (let figure = 1; figure <= 16; figure++) {
    assert.ok((await readFile(join(tokengeist, "figures", `figure-${figure}.png`))).length);
  }
  assert.match(await readFile(join(tokengeist, "figures", "ATTRIBUTION.md"), "utf8"), /creativecommons\.org\/licenses\/by\/4\.0/);
  assert.match(await readFile(join(tokengeist, "bibliography.csl.json"), "utf8"), /2607\.22610v2/);
  assert.match(await readFile(join(tokengeist, "slides", "trace-lab.md"), "utf8"), /cutoff/i);
  const odyssey = join(site, "demos", "odyssey");
  assert.match(await readFile(join(odyssey, "bibliography.csl.json"), "utf8"), /s16\.pdf/);
  assert.match(await readFile(join(odyssey, "references", "odyssey.json"), "utf8"), /s16\.pdf/);
  assert.match(await readFile(join(odyssey, "refresh", "odyssey-paper.md"), "utf8"), /0\.42/);
  const gan = join(site, "demos", "gan");
  assert.match(await readFile(join(gan, "bibliography.csl.json"), "utf8"), /1406\.2661v1/);
  assert.match(await readFile(join(gan, "refresh", "gan-paper.md"), "utf8"), /Parzen/);
  const pathDemo = join(site, "demos", "path-dependence");
  assert.match(await readFile(join(pathDemo, "bibliography.csl.json"), "utf8"), /amr\.2009\.44885978/);
  assert.match(await readFile(join(pathDemo, "sim", "urn.js"), "utf8"), /CracktroSim\.simulator/);
  await assert.rejects(access(join(pathDemo, "sim.js")), { code: "ENOENT" });
  await assert.rejects(access(join(pathDemo, "fonts")), { code: "ENOENT" });
  await assert.rejects(access(join(pathDemo, "assets/avatars")), { code: "ENOENT" });
  await access(join(site, "knobs.js"));
  assert.match(await readFile(join(pathDemo, "index.html"), "utf8"), /src="\.\.\/\.\.\/sim\.js"/);
  const sdt = join(site, "demos", "self-determination");
  assert.match(await readFile(join(sdt, "bibliography.bib"), "utf8"), /10\.1037\/0003-066X\.55\.1\.68/i);
  assert.match(await readFile(join(sdt, "slides", "reason-map.md"), "utf8"), /locator: figure 1/);
  const wanninkhof = join(site, "demos", "wanninkhof");
  assert.match(await readFile(join(wanninkhof, "bibliography.csl.json"), "utf8"), /10\.1029\/92jc00188/i);
  assert.match(await readFile(join(wanninkhof, "refresh", "wanninkhof-paper.md"), "utf8"), /21\.9/);
  assert.match(await readFile(join(wanninkhof, "slides", "gust-lab.md"), "utf8"), /\{#gust-lab\}/);
  const carbon = join(site, "demos", "ocean-carbon");
  assert.match(await readFile(join(carbon, "bibliography.csl.json"), "utf8"), /Heterotrophic_activity_revisited\.pdf/);
  await access(join(carbon, "references", "duarte-2010.json"));
  await access(join(carbon, "refresh", "lecture.md"));
});

test("Pages stages paper demos with or without verified completion and warns only when unverified", async t => {
  const temp = await mkdtemp(join(tmpdir(), "cracktro-pages-paper-gate-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const sourceRoot = join(temp, "source");
  const site = join(temp, "site");
  await Promise.all([mkdir(sourceRoot), mkdir(site)]);
  for (const demo of ["paper", "ordinary"]) {
    await cp(new URL("../../demos/onnx-webgpu/", import.meta.url), join(sourceRoot, demo), { recursive: true });
  }
  await cp(new URL("../../demos/gan/bibliography.csl.json", import.meta.url), join(sourceRoot, "paper", "bibliography.csl.json"));
  await writeFile(join(site, "runtime.js"), "// Site runtime");
  const registry = {
    ordinary: { assets: [], paper: false },
    paper: { assets: [], paper: false },
  };
  const warning = t.mock.method(console, "warn", () => {});
  const stage = async issue => {
    warning.mock.resetCalls();
    await stagePagesDemos(site, false, { registry, sourceRoot });
    await access(join(site, "demos", "paper", "index.html"));
    await access(join(site, "demos", "ordinary", "index.html"));
    await assert.rejects(access(join(site, "demos", "paper", ".github", "paper-finish.json")));
    const warnings = warning.mock.calls.map(call => call.arguments[0]);
    assert.deepEqual(warnings, issue
      ? [`paper: Pages staging without verified paper completion: ${issue}; rerun paper/finish.mjs for these inputs`]
      : []);
  };
  await stage("missing .github/paper-finish.json");

  const paperRoot = join(sourceRoot, "paper");
  await mkdir(join(paperRoot, ".github"), { recursive: true });
  const reportPath = join(paperRoot, ".github", "paper-finish.json");
  const report = {
    revision: "a".repeat(40),
    inputFingerprint: paperInputFingerprint(paperRoot),
    author: "@author",
    reviewers: ["@reviewer-one", "@reviewer-two"],
    ranked: 1,
    below: [],
    targetCount: 1,
    targetRequired: 1,
    targetShare: 1,
    distributionPass: true,
    boringnessFailures: [],
    missing: [],
    errors: [],
    finale: { id: "finale", score: 90 },
    liveness: { complete: true, pass: true, chartFailures: [] },
    pass: true,
  };
  await writeFile(reportPath, "{");
  await stage(".github/paper-finish.json is not valid JSON");
  for (const changes of [{ finale: { ...report.finale, score: 89 } }, { distributionPass: false }, { targetRequired: 0 }]) {
    await writeFile(reportPath, JSON.stringify({ ...report, ...changes }));
    await stage("paper finish evidence is incomplete");
  }
  await writeFile(reportPath, JSON.stringify(report));
  await stage();

  await writeFile(join(paperRoot, "slides.md"), `${await readFile(join(paperRoot, "slides.md"), "utf8")}\n`);
  await stage("paper finish evidence is stale");

  await rm(join(paperRoot, "og.png"));
  const failedSite = join(temp, "failed-site");
  await mkdir(failedSite);
  await writeFile(join(failedSite, "runtime.js"), "// Site runtime");
  await assert.rejects(stagePagesDemos(failedSite, false, { registry, sourceRoot }), /og\.png/);
  const files = await readdir(join(paperRoot, "deck"));
  assert.deepEqual((await readdir(join(failedSite, "demos", "paper", "deck"))).sort(), files.sort());
  for (const file of files) {
    assert.deepEqual(
      await readFile(join(failedSite, "demos", "paper", "deck", file)),
      await readFile(join(paperRoot, "deck", file)),
    );
  }
});
