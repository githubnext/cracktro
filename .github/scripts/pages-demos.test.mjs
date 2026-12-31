import { existsSync } from "node:fs";
import { access, cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { test } from "node:test";
import { stagePages } from "./pages-demos.mjs";
import { checkImages, imageInfo, renderImages } from "../../skills/cracktro/build/images.js";
import { checkOntologyAssets } from "../../skills/cracktro/build/ontology.js";
import { CORE_ENGINE, readLayout } from "../../skills/cracktro/scaffold.mjs";
import { paperInputFingerprint } from "../../skills/cracktro/paper/finish.mjs";
import { runtimeRelease } from "../../skills/cracktro/release.mjs";
import { startPreview } from "../../skills/cracktro/serve.mjs";
import { pagesMembers } from "../../skills/cracktro/workspace.mjs";
import { discover } from "../../skills/cracktro/workspace/discover.mjs";

const publishedLayouts = (root, config) => pagesMembers(discover(root, config).talks);

test("gallery metadata discovery excludes research-only and unpublished directories", async t => {
  const root = await mkdtemp(join(tmpdir(), "cracktro-gallery-discovery-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "demos", "research", "refresh"), { recursive: true });
  await mkdir(join(root, "demos", "published"), { recursive: true });
  await mkdir(join(root, "demos", "private"), { recursive: true });
  await writeFile(join(root, "demos", "published", "Cracktro.md"), "# Published\n");
  await writeFile(join(root, "demos", "private", "Cracktro.md"), "---\npages: off\n---\n# Private\n");
  assert.deepEqual(publishedLayouts(root, { roots: ["demos"] }).map(talk => talk.id), ["demos/published"]);
});

test("gallery authoring previews serve the shared runtime at the deck's script URL", async () => {
  const root = new URL("../../demos/", import.meta.url);
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const { name } = entry;
    const cwd = fileURLToPath(new URL(`${name}/`, root));
    if (!existsSync(join(cwd, ".github/cracktro.md"))) continue;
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
  for (const [demo, layout, index] of [
    ["the-last-chlorine", ".github/cracktro.md", "index.html"],
    ["sarsop", "Cracktro.md", "public/index.html"],
  ]) {
    const root = new URL(`../../demos/${demo}/`, import.meta.url);
    const demoLayout = readLayout(await readFile(new URL(layout, root), "utf8"));
    const demoHtml = await readFile(new URL(index, root), "utf8");
    assert.ok(demoHtml.includes(`<link rel="canonical" href="${demoLayout.url}">`), demo);
    assert.ok(demoHtml.includes(`property="og:image" content="${demoLayout["social-image"]}"`), demo);
    assert.ok(demoHtml.includes(`property="og:image:alt" content="${demoLayout["social-image-alt"]}"`), demo);
    const jsonLd = demoHtml.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
    assert.ok(jsonLd, demo);
    assert.equal(JSON.parse(jsonLd[1]).url, demoLayout.url, demo);
  }
  await stagePages(site);
  checkOntologyAssets(join(site, "runtime"));
  const gallery = await readFile(join(site, "index.html"), "utf8");
  assert.match(gallery, /<h1>Cracktro gallery<\/h1>/);
  assert.match(gallery, /id="gallery-search"/);
  assert.match(gallery, /aria-label="Filter by label"/);
  assert.match(gallery, /href="\.\/demos\/pi\/"[^>]*>[\s\S]*?Headless Pi in GitHub Agentic Workflows/);
  const pi = await readFile(join(site, "demos/pi/index.html"), "utf8");
  assert.ok(pi.includes('<link rel="canonical" href="https://githubnext.github.io/cracktro/demos/pi/">'));
  assert.ok(gallery.includes('<img src="./demos/pi/og.png" alt="" loading="lazy" decoding="async">'));
  assert.deepEqual(imageInfo(await readFile(join(site, "demos/pi/og.png"))), { format: "png", width: 1200, height: 630 });
  const articles = [...gallery.matchAll(/<article>([\s\S]*?)<\/article>/g)].map(match => match[1]);
  assert.ok(articles.length >= 24, "expected every published and external deck card in gallery");
  assert.match(gallery, /href="https:\/\/githubnext\.github\.io\/the-factory-mindset\/"/);
  assert.match(gallery, /href="https:\/\/github\.com\/githubnext\/the-factory-mindset"/);
  assert.match(gallery, /href="https:\/\/github\.github\.com\/gh-aw\/cracktro\/"/);
  assert.match(gallery, /href="https:\/\/github\.com\/github\/gh-aw"/);
  for (const card of articles) {
    const href = card.match(/href="([^"]+)"/)?.[1] || "<unknown>";
    const desc = card.match(/<div class="gallery-card-body">[\s\S]*?<p>([\s\S]*?)<\/p>/)?.[1]?.trim() || "";
    const tagCount = [...card.matchAll(/class="gallery-tag" data-tag="([^"]+)"/g)].length;
    assert.ok(desc.length > 0, `${href}: gallery card must have a non-empty description`);
    assert.ok(tagCount > 0, `${href}: gallery card must have at least one label`);
  }
  const root = resolve(fileURLToPath(new URL("../../", import.meta.url)));
  const config = JSON.parse(await readFile(join(root, "cracktro.workspace.json"), "utf8"));
  for (const { file, layout } of publishedLayouts(root, config)) {
    assert.ok((layout.description || layout["social-description"] || "").trim().length > 0, `${file}: missing description`);
    assert.ok((layout.tags || layout.labels || "").split(",").map(s => s.trim()).filter(Boolean).length > 0, `${file}: missing tags/labels`);
  }
  assert.match(gallery, /<a class="gallery-github" href="https:\/\/github\.com\/githubnext\/cracktro"/);
  assert.match(gallery, /aria-label="View source on GitHub"/);
  assert.doesNotMatch(gallery, /<base\b/);
  const starter = await readFile(join(site, "demo/index.html"), "utf8");
  assert.match(starter, /<meta name="cracktro-checkpoints" content="on">/);
  assert.match(starter, /data-cracktro-demo-base="\.\.\/demos\/"/);
  assert.match(starter, /<link rel="canonical" href="https:\/\/githubnext\.github\.io\/cracktro\/demo\/">/);
  assert.equal(runtimeRelease(await readFile(join(site, "runtime/runtime.js"), "utf8")), null);
  assert.ok(existsSync(join(site, "runtime/checkpoint.js")));
  const cards = [];
  for (const path of ["demo/", "demos/allocation-lab/", "demos/attention/", "demos/cyp2d6/", "demos/d3/", "demos/dark-matter/", "demos/dc-traffic/", "demos/gan/", "demos/jacdac/", "demos/llguidance/", "demos/low-power-cmos/", "demos/ocean-carbon/", "demos/onnx-webgpu/", "demos/odyssey/", "demos/path-dependence/", "demos/polychromy/", "demos/sarsop/", "demos/self-determination/", "demos/soc-x/", "demos/tempo-tracking/", "demos/the-last-chlorine/", "demos/tokengeist/", "demos/wanninkhof/", "demos/waterloo/"]) {
    const html = await readFile(join(site, path, "index.html"), "utf8");
    assert.ok(gallery.includes(`href="./${path}"`), path);
    const ontology = html.match(/<template id="cracktro-ontology">(.*?)<\/template>/);
    if (ontology) {
      const graph = JSON.parse(ontology[1]);
      const snapshot = JSON.parse(await readFile(new URL(`../../${path === "demo/" ? "" : path}.github/cracktro-ontology.json`, import.meta.url), "utf8"));
      assert.deepEqual(graph.nodes.map(n => [n.id, n.slides, n.refs]), snapshot.nodes.map(n => [n.id, n.slides, n.refs || []]), path);
      assert.deepEqual(graph.edges, snapshot.edges.map(({ source, target, type }) => ({ source, target, label: type })), path);
    }
    const image = `https://githubnext.github.io/cracktro/${path}og.png`;
    assert.ok(html.includes(`property="og:image" content="${image}"`), path);
    assert.ok(html.includes(`name="twitter:image" content="${image}"`), path);
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.match(html, /property="og:image:alt" content="[^"]+"/);
    if (path !== "demos/jacdac/") assert.match(html, /id="cracktro-loader"[^>]*>\s*<img class="ld-thumbnail" src="\.\/og.png"/);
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
  await stagePages(site);
  const engine = join(site, "runtime");
  await assert.rejects(access(join(site, "runtime.js")), { code: "ENOENT" });
  for (const [demo, slide] of [["allocation-lab", "repeat-and-bound"], ["attention", "title"], ["cyp2d6", "core-alleles"], ["d3", "join"], ["dark-matter", "pattern"], ["dc-traffic", "same-load"], ["gan", "balance-the-mix"], ["llguidance", "derivative-lab"], ["low-power-cmos", "square-law"], ["ocean-carbon", "carbon-lab"], ["onnx-webgpu", "int4-verification"], ["odyssey", "contention"], ["path-dependence", "urn-lab"], ["sarsop", "benchmark"], ["self-determination", "reason-map"], ["tempo-tracking", "title"], ["the-last-chlorine", "title"], ["tokengeist", "trace-lab"], ["wanninkhof", "gust-lab"], ["waterloo", "the-hill-is-a-trap"]]) {
    const index = pathToFileURL(join(site, "demos", demo, "index.html"));
    const html = await readFile(index, "utf8");
    const scripts = [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map(([, src]) => new URL(src, index));
    assert.equal(fileURLToPath(scripts[0]), join(engine, "runtime.js"));
    assert.ok(scripts.some(url => url.pathname.endsWith(`/deck/${slide}.js`)));
    for (const script of scripts) assert.ok((await readFile(script, "utf8")).length);
    assert.ok([`#title`, `#${slide}`].some(hash => html.includes(`https://githubnext.github.io/cracktro/demos/${demo}/${hash}`)), demo);
  }
  const d3 = join(site, "demos/d3");
  for (const file of ["d3-selection.js", "LICENSE"])
    assert.equal(await readFile(join(d3, "d3-selection", file), "utf8"),
      await readFile(new URL(`../../demos/d3/public/d3-selection/${file}`, import.meta.url), "utf8"));
  assert.match(await readFile(join(d3, "bibliography.csl.json"), "utf8"), /10\.1109\/tvcg\.2011\.185/);
  assert.match(await readFile(join(d3, "index.html"), "utf8"), /src="\.\/deck\/cracktro3d\.js"/);
  await access(join(d3, "deck", "cracktro3d.js"));
  await access(join(engine, "cracktro3d.js"));
  await assert.rejects(access(join(d3, "stories", "cracktro3d.json")), { code: "ENOENT" });
  await assert.rejects(access(join(engine, "d3-selection.js")), { code: "ENOENT" });
  const lab = join(site, "demos/allocation-lab");
  assert.match(await readFile(join(lab, "index.html"), "utf8"), /src="\.\.\/\.\.\/runtime\/viz\.js"/);
  assert.match(await readFile(join(lab, "bibliography.csl.json"), "utf8"), /10\.1145\/988772\.988792/);
  for (const name of ["stories", "slides", "viz.js", "runtime.js"])
    await assert.rejects(access(join(lab, name)), { code: "ENOENT" });
  assert.equal(await readFile(join(site, "demos/llguidance/replay.py"), "utf8"),
    await readFile(new URL("../../demos/llguidance/replay.py", import.meta.url), "utf8"));
  const waterloo = await readFile(join(site, "demos/waterloo/index.html"), "utf8");
  assert.match(waterloo, /type="module" src="\.\.\/\.\.\/runtime\/voxels\.js"/);
  assert.match(waterloo, /src="\.\/scenes\.js"/);
  assert.match(waterloo, /src="\.\/images\.js"/);
  const plates = checkImages(join(site, "demos/waterloo"));
  assert.ok(plates.assets.length);
  assert.equal(await readFile(join(site, "demos/waterloo/images.js"), "utf8"), renderImages(plates));
  await assert.rejects(access(join(engine, "scenes.js")), { code: "ENOENT" });
  for (const file of ["voxels.js", "cracktro3d.js", "voxel-worker.js", "voxel-bricks.js", "assets/voxels/raycast.frag"])
    await access(join(engine, file));
  await access(join(site, "demos/waterloo/chapters.svg"));
  const darkMatter = join(site, "demos", "dark-matter");
  assert.match(await readFile(join(darkMatter, "bibliography.csl.json"), "utf8"), /10\.4236\/ijaa\.2026\.161003/);
  assert.match(await readFile(join(darkMatter, "bibliography.bib"), "utf8"), /10\.3847\/1538-4357\/ad4ed8/);
  assert.match(await readFile(join(darkMatter, "locales/es-CL.json"), "utf8"), /volantín/);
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
  await access(join(engine, "knobs.js"));
  assert.match(await readFile(join(pathDemo, "index.html"), "utf8"), /src="\.\.\/\.\.\/runtime\/sim\.js"/);
  const containerization = join(site, "demos", "containerization");
  const containerizationIndex = pathToFileURL(join(containerization, "index.html"));
  const containerizationHtml = await readFile(containerizationIndex, "utf8");
  const runtime = containerizationHtml.match(/<script type="module" src="(\.\.\/\.\.\/runtime\/runtime\.js)"/);
  assert.ok(runtime, "Containerization uses the shared runtime");
  assert.doesNotMatch(containerizationHtml, /src="[^"]*\bvoxels\.js"/);
  const runtimeUrl = new URL(runtime[1], containerizationIndex);
  for (const file of ["cracktro3d.js", "shader-program.js"])
    await access(new URL(file, runtimeUrl));
  for (const file of ["favicon.svg", "deck/before-the-box.js", "deck/terminal-operations.js", "sim/terminal.js", "sim/network.js", "world/port-world.js", "refresh/evidence.md"]) {
    await access(join(containerization, file));
  }
  await assert.rejects(access(join(containerization, "assets/voxels/raycast.frag")), { code: "ENOENT" });
  const sdt = join(site, "demos", "self-determination");
  assert.match(await readFile(join(sdt, "bibliography.bib"), "utf8"), /10\.1037\/0003-066X\.55\.1\.68/i);
  assert.match(await readFile(join(sdt, "slides", "reason-map.md"), "utf8"), /locator: figure 1/);
  const tempo = join(site, "demos", "tempo-tracking");
  assert.match(await readFile(join(tempo, "bibliography.csl.json"), "utf8"), /archives\.ismir\.net\/ismir2015\/paper\/000239\.pdf/);
  const dcTraffic = join(site, "demos", "dc-traffic");
  assert.match(await readFile(join(dcTraffic, "bibliography.csl.json"), "utf8"), /10\.1145\/1879141\.1879175/i);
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
  const sourceRoot = join(temp, "demos");
  const site = join(temp, "site");
  await Promise.all([mkdir(sourceRoot), mkdir(site)]);
  for (const demo of ["paper", "ordinary"]) {
    await cp(new URL("../../demos/onnx-webgpu/", import.meta.url), join(sourceRoot, demo), { recursive: true });
  }
  await cp(new URL("../../demos/gan/bibliography.csl.json", import.meta.url), join(sourceRoot, "paper", "bibliography.csl.json"));
  const warning = t.mock.method(console, "warn", () => {});
  const stage = async issue => {
    warning.mock.resetCalls();
    await stagePages(site, sourceRoot);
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
  await assert.rejects(stagePages(failedSite, sourceRoot), /og\.png/);
  assert.deepEqual(await readdir(failedSite), [], "a failed build leaves no partial deployment");
});
