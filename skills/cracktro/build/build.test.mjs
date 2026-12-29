import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { aggregateBibliography, buildDeck, checkBibliography, createBuild, renderCaptions, resolveBuildOptions } from "./index.js";
import cracktro from "./vite.js";
import { loadSlides, parseSlides, readSlidesMarkdown, renderReading, splitSlidesFile, writeSlidesMarkdown } from "./slides.js";
import { validateRecords } from "./bibliography.js";
import { bibtex } from "./bibtex.js";
import { syncOntology } from "./ontology.js";
import { loadLayout } from "./layout.js";
import { parseLegacyData, renderData } from "./data.js";
import { captionsData } from "./slides.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = "talks/portable/";
const PAGE_URL = `https://example.test/project/${PAGE}`;
const HTML = readFileSync(join(HERE, "fixtures/host-index.html"), "utf8");
const SLIDES = `# A framework-independent host deck

### A portable opening {#opening}

#### Summary

The host and the skill can live in different directories.

#### Keywords

portable, host

#### Captions

- The deck is a static page.
- Its metadata comes from these slides.

### A useful ending {#ending}

#### Summary

The same build API works after any static site generator.

#### Keywords

build, metadata

#### Captions

- Copy the public files into your output.
- Then enhance the index and emit captions.
`;

// Project-local fixtures never rely on the source checkout's demo or OS scratch directories.
function fixture(t, { layout = true, html = HTML } = {}) {
  const root = join(HERE, "fixtures", `.host-${randomUUID()}`);
  const put = (path, body) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
    return file;
  };
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const deck = put(`web/static/${PAGE}index.html`, html);
  const slides = put("content/talk.md", SLIDES);
  const output = put(`web/output/${PAGE}index.html`, html.replace("<body>", "<body data-built>"));
  if (layout) put(".github/cracktro.md", `---\ndeck: web/static/${PAGE.slice(0, -1)}\nslides: content/talk.md\nserve: web/static\nurl: ${PAGE_URL}\n---\n`);
  return { root, put, deck, slides, output, options: { root, outDir: "web/output", base: "/project/" } };
}

test("build adapters compile fresh locale resources without touching source HTML or leaving stale metadata", async t => {
  const f = fixture(t);
  const dir = dirname(f.deck);
  const manifest = { version: 1, defaultLocale: "en", locales: {
    en: { label: "English", file: "locales/en.json" },
    de: { label: "Deutsch", file: "locales/de.json" },
  } };
  const file = (name, value) => f.put(relative(f.root, join(dir, name)), JSON.stringify(value));
  file("localization.json", manifest);
  file("locales/en.json", { title: "Welcome" });
  file("locales/de.json", { title: "Willkommen" });
  const build = createBuild(f.options);
  const first = await build.validate();
  assert.equal(first.localization.locales.de.messages.title, "Willkommen");
  assert.match(first.html, /name="cracktro-localization"/);
  assert.equal(readFileSync(f.deck, "utf8"), HTML);
  file("locales/de.json", { title: "Guten Tag" });
  const written = await build.write();
  assert.equal(written.localization.locales.de.messages.title, "Guten Tag");
  assert.match(readFileSync(f.output, "utf8"), /Guten%20Tag/);
  file("locales/de.json", { typo: "Wrong key" });
  const before = readFileSync(f.output, "utf8");
  await assert.rejects(build.write(), /unknown message key/);
  assert.equal(readFileSync(f.output, "utf8"), before, "invalid resources fail before output writes");
  rmSync(join(dir, "localization.json"));
  const removed = await build.write();
  assert.equal(removed.localization, undefined);
  assert.doesNotMatch(removed.html, /cracktro-localization/);
});

const paper = JSON.parse(readFileSync(join(HERE, "../starter/references/alce.json"), "utf8"));
const cite = `\n#### Bibliography\n\n- ref: alce\n  role: supporting\n  locator: page 6465\n  claim: Citation support is a separate criterion.\n`;

test("ontology is opt-in, fail-closed and never carries raw data or stale links into the page", async t => {
  const f = fixture(t);
  const approved = { reviewed: true, publish: true };
  const a = { ...approved, id: "a", label: "Theory & practice", type: "Idea", slides: ["ending", "missing"], refs: ["alce", "unused"] };
  const b = { ...approved, id: "b", label: "Example", type: "Case" };
  const edge = { ...approved, source: "a", target: "b", type: "explains" };
  const snapshot = { ...approved, version: 1, nodes: [a, b], edges: [edge] };
  const put = data => f.put(".github/cracktro-ontology.json", JSON.stringify(data));
  put(snapshot);
  const layout = readFileSync(join(f.root, ".github/cracktro.md"), "utf8");
  const mode = value => f.put(".github/cracktro.md", layout.replace("deck:", `ontology: ${value}\ndeck:`));
  assert.equal((await createBuild(f.options).validate()).ontology, undefined);
  mode("yes");
  assert.throws(() => createBuild(f.options), /ontology must be on or off/);
  mode("on");
  f.put("content/references/alce.json", JSON.stringify(paper));
  f.put("content/talk.md", SLIDES + cite);
  const build = createBuild(f.options);
  put({ ...snapshot, nodes: [a, b,
    { ...a, id: "c", label: "Unpublished", publish: false },
    { ...a, id: "d", label: "Draft", reviewed: "true" },
    { ...a, id: "e", summary: "token=do-not-share" },
    { ...a, id: "f", raw: "Private snippet" },
    { ...a, id: "g", summary: "</template><img>" },
    { ...a, id: "h", label: "person@example.org" },
  ], edges: [edge, { ...edge, source: "c" }, { ...edge, reviewed: false, type: "secret" }] });
  const result = await build.validate();
  assert.deepEqual(result.ontology.nodes.map(n => n.id), ["a", "b"]);
  assert.deepEqual(result.ontology.nodes[0].slides, ["ending"]);
  assert.deepEqual(result.ontology.nodes[0].refs, ["alce"]);
  assert.deepEqual(result.ontology.edges, [{ source: "a", target: "b", label: "explains" }]);
  assert.match(result.html, /Theory \\u0026 practice/);
  assert.doesNotMatch(result.html, /Unpublished|Draft|do-not-share|Private snippet|person@example|<\/template><img>/);
  assert.equal(build.render(result.html).html, result.html);
  for (const value of [{ ...snapshot, reviewed: false }, { ...snapshot, publish: false },
    { ...snapshot, nodes: [] }, { ...snapshot, nodes: [a, a] }, null]) {
    put(value);
    assert.doesNotMatch(build.render(result.html).html, /cracktro-ontology/);
  }
  f.put(".github/cracktro-ontology.json", "{");
  assert.equal((await build.validate()).ontology, undefined);
  rmSync(join(f.root, ".github/cracktro-ontology.json"));
  assert.equal((await build.validate()).ontology, undefined);
  put(snapshot);
  mode("off");
  assert.doesNotMatch(createBuild(f.options).render(result.html).html, /cracktro-ontology/);
  f.put("web/output/.github/cracktro-ontology.json", JSON.stringify(snapshot));
  await assert.rejects(buildDeck(f.options), /exclude .github\/cracktro-ontology.json/);
});

test("checkpoints are opt-in and need the ontology", t => {
  const f = fixture(t);
  const layout = readFileSync(join(f.root, ".github/cracktro.md"), "utf8");
  const keys = value => f.put(".github/cracktro.md", layout.replace("deck:", `${value}deck:`));
  assert.equal(loadLayout(f.root).checkpoints, "off");
  keys("ontology: on\ncheckpoints: yes\n");
  assert.throws(() => createBuild(f.options), /checkpoints must be on or off/);
  keys("checkpoints: on\n");
  assert.throws(() => createBuild(f.options), /checkpoints: on needs ontology: on/);
  keys("ontology: on\ncheckpoints: on\n");
  assert.equal(loadLayout(f.root).checkpoints, "on");
});

function sharedOntology(f) {
  const layout = readFileSync(join(f.root, ".github/cracktro.md"), "utf8");
  f.put(".github/cracktro.md", layout.replace("deck:", "ontology: on\nruntime: web/static/shared\ndeck:"));
  const approved = { reviewed: true, publish: true };
  f.put(".github/cracktro-ontology.json", JSON.stringify({
    ...approved, version: 1, nodes: [{ ...approved, id: "a", label: "Theory", type: "Idea" }], edges: [],
  }));
  for (const name of ["ontology.js", "graph.js", "msagl.js", "msagl-LICENSE.txt"])
    f.put(`web/output/shared/${name}`, readFileSync(join(HERE, "../engine", name)));
}

test("ontology checks the published shared runtime without leaving the output root", async t => {
  const f = fixture(t);
  sharedOntology(f);
  assert.match((await buildDeck(f.options)).html, /cracktro-ontology/);
  rmSync(join(f.root, "web/output/shared/ontology.js"));
  f.put("web/static/shared/ontology.js", "");
  await assert.rejects(buildDeck(f.options), /missing local ontology.js/);
  f.put("web/output/index.html", HTML);
  await assert.rejects(buildDeck({ ...f.options, deck: dirname(f.deck), page: "/" }), /runtime.*inside.*output/);
});

test("disabled ontology strips complete projections without rescanning unmatched openers", () => {
  const keep = `<template id="other">keep</template>`;
  const stale = `<template id=cracktro-ontology>{"old":true}</template>\n`;
  const another = `<TEMPLATE id='cracktro-ontology' >\n{"label":"a < b"}\n</TEMPLATE>\n`;
  const incomplete = "<template id=cracktro-ontology>".repeat(40_000);
  const start = performance.now();
  assert.equal(syncOntology(stale + keep + another + incomplete), keep + incomplete);
  assert.ok(performance.now() - start < 5000, "stripping unmatched templates took over 5 seconds");
});

test("parallel split-slide edits resolve one record offline; moving and removing uses rebuilds backlinks", async t => {
  const f = fixture(t);
  splitSlidesFile(f.slides);
  const opening = join(f.root, "content/slides/opening.md");
  const ending = join(f.root, "content/slides/ending.md");
  const index = readFileSync(f.slides, "utf8");
  const first = readFileSync(opening, "utf8") + cite;
  writeFileSync(opening, first);
  assert.throws(() => loadSlides(f.slides), /opening.md.*unresolved citation alce/);
  f.put("content/references/import.json", JSON.stringify([paper, { id: "unused", type: "webpage", title: "Not cited", URL: "https://example.org/" }]));
  const second = readFileSync(ending, "utf8") + cite.replace("supporting", "counterpoint");
  writeFileSync(ending, second);
  assert.equal(readFileSync(opening, "utf8"), first);
  assert.equal(readFileSync(f.slides, "utf8"), index);
  const result = await buildDeck(f.options);
  const out = name => JSON.parse(readFileSync(join(dirname(result.indexFile), name), "utf8"));
  assert.deepEqual(out("bibliography.json"), result.bibliography);
  assert.deepEqual(out("bibliography.csl.json"), [paper]);
  assert.deepEqual(result.bibliography.usages, { alce: ["opening", "ending"] });
  assert.match(result.html, /\[references: alce \(counterpoint\)\]/);
  assert.match(result.html, /"citation":\[\{"@type":"CreativeWork"/);
  for (const text of [result.captions, renderReading(result.slides)]) {
    checkBibliography(result.slides, text);
    assert.doesNotMatch(text, /Not cited/);
    assert.throws(() => checkBibliography(result.slides, text.replace("counterpoint", "attribution")), /stale/);
    const assignment = JSON.parse(text.slice(text.indexOf(" = ") + 3).trimEnd().slice(0, -1));
    const reading = assignment.reading ?? assignment;
    assert.deepEqual(reading.opening.bibliographyBibtex, { alce: bibtex([paper]) });
    assert.throws(() => checkBibliography(result.slides, text.replace("@inproceedings{alce", "@misc{alce")), /stale BibTeX download/);
  }
  assert.match(renderCaptions(result.slides.slice(1)), /10\.18653/);
  const original = readSlidesMarkdown(f.slides);
  const reordered = original.slice(0, original.indexOf("### ")) + second + "\n" + first;
  writeSlidesMarkdown(f.slides, reordered, original);
  const moved = loadSlides(f.slides);
  const order = [{ band: "intro", slides: ["ending"] }, { band: "closing", slides: ["opening"] }];
  const aggregate = aggregateBibliography(moved, order);
  assert.deepEqual(aggregate.bands, { intro: ["alce"], closing: ["alce"] });
  assert.deepEqual(aggregate.usages.alce, ["ending", "opening"]);
  writeSlidesMarkdown(f.slides, second, readSlidesMarkdown(f.slides));
  const remaining = loadSlides(f.slides);
  assert.deepEqual(aggregateBibliography(remaining).usages.alce, ["ending"]);
  assert.throws(() => checkBibliography(remaining, result.captions), /opening/);
});

test("PDF charts keep the paper reference separate from the approved screenshot", () => {
  const source = `${SLIDES}\n#### Bibliography\n\n- ref: paper\n  role: supporting\n  chart: fig-2\n  locator: page 3, Figure 2\n  note: CC BY 4.0\n`;
  assert.equal(parseSlides(source)[1].bibliography[0].chart, "fig-2");
  assert.throws(() => parseSlides(source.replace("fig-2", "../figure.png")), /invalid citation chart id/);
  for (const field of ["locator", "note"])
    assert.throws(() => parseSlides(source.split(`  ${field}:`)[0]), /locator and rights note/);
});

test("historical plates need distinct slide-wide attributions with creator, source and rights", t => {
  const f = fixture(t);
  const plate = "- ref: engraving\n  role: attribution\n  display: historical\n  note: Public domain in the USA.\n";
  const source = `${SLIDES}\n#### Bibliography\n\n${plate}`;
  for (const invalid of [source.replace("attribution", "supporting"), source.split("  note:")[0], source + "  step: 1\n"])
    assert.throws(() => parseSlides(invalid), /slide-wide attribution/);
  assert.throws(() => parseSlides(source + plate), /distinct references/);
  assert.equal(parseSlides(source + plate.replace("engraving", "map"))[1].bibliography.length, 2);
  assert.throws(() => parseSlides(source + "  element: portrait\n" + plate.replace("engraving", "map") + "  element: portrait\n"), /distinct elements/);
  writeFileSync(f.slides, source + "  element: portrait\n");
  const record = { id: "engraving", type: "graphic", title: "The sitter", issued: { "date-parts": [[1870]] } };
  const author = [{ literal: "A. Artist" }], URL = "https://example.org/plate/1";
  for (const fields of [{ author }, { URL }]) {
    f.put("content/references/plate.json", JSON.stringify({ ...record, ...fields }));
    assert.throws(() => loadSlides(f.slides), /creator credit and a source URL/);
  }
  f.put("content/references/plate.json", JSON.stringify({ ...record, author, URL }));
  assert.equal(loadSlides(f.slides)[1].bibliography[0].element, "portrait");
});

test("monolithic bibliography migration preserves claim links; malformed annotations fail at source", t => {
  const f = fixture(t);
  const source = SLIDES + cite + "  element: chart\n  step: 2\n  evidence: ev-result\n  measurement: sample\n  display: inline\n";
  f.put("content/references/alce.json", JSON.stringify(paper));
  writeFileSync(f.slides, source);
  const before = loadSlides(f.slides);
  splitSlidesFile(f.slides);
  assert.equal(readSlidesMarkdown(f.slides), source);
  assert.deepEqual(loadSlides(f.slides)[1].bibliography, before[1].bibliography);
  for (const change of ["page -1", "page 10-2", "figure 0", "table", "unknown 1", "eqs. 9-7", "page 5, bogus", "page 5, "])
    assert.throws(() => parseSlides(source.replace("page 6465", change)), /locator/);
  // papers cite exact equations, and compound locators narrow a page to a passage
  for (const change of ["equation 12", "eq. (3)", "§3, p. 5, Eqs. 7–9", "section 4.2, page 6, equations 12-13"])
    assert.equal(parseSlides(source.replace("page 6465", change))[1].bibliography[0].locator, change);
  assert.throws(() => parseSlides(source.replace("supporting", "made-up")), /role/);
  assert.throws(() => parseSlides(source.replace("step: 2", "step: 0")), /step/);
  assert.throws(() => parseSlides(source + "  note: private: draft\n"), /sensitive/);
  assert.throws(() => parseSlides(source + "  role: supporting\n"), /unique/);
});

test("CSL validation normalizes identifiers and rejects ambiguous or sensitive metadata", () => {
  assert.throws(() => renderCaptions(parseSlides(SLIDES + cite)), /unresolved citation/);
  const preprint = { id: "preprint", type: "article", title: paper.title, URL: "https://arxiv.org/abs/2305.14627v1" };
  assert.throws(() => validateRecords([preprint, { ...preprint, id: "pdf", URL: "https://arxiv.org/pdf/2305.14627v1.pdf" }]), /duplicate/);
  assert.throws(() => validateRecords([{ ...preprint, archive: "arXiv", archive_location: "2305.14627v2" }]), /conflicting/);
  const doi = { ...paper, DOI: `https://doi.org/${paper.DOI.toUpperCase()}` };
  assert.equal(validateRecords([doi]).get("alce").DOI, paper.DOI);
  assert.throws(() => validateRecords([paper, { ...doi, id: "alias" }]), /duplicate.*DOI/);
  assert.throws(() => validateRecords([paper, { ...paper, title: "Other", DOI: "10.1234/other", URL: "https://example.org" }]), /duplicate.*id/);
  for (const invalid of [
    { title: "" }, { type: "unknown" }, { author: [{}] }, { issued: { "date-parts": [[2024, 2, 31]] } },
    { note: "for internal review" }, { private: true }, { author: [{ literal: "Group", email: "hidden" }] },
    { URL: "javascript:alert(1)" }, { URL: "https://user:pass@example.org" }, { URL: "https://127.0.0.1" },
    { URL: "https://private.internal/" }, { URL: "https://example.org/?token=secret" }, { URL: "https://doi.org/10.1234/different" },
  ]) assert.throws(() => validateRecords([{ ...paper, ...invalid }]));
});

test("split slide edits touch only the named file and reordering changes only the index", t => {
  const f = fixture(t);
  const opening = join(f.root, "content/slides/opening.md");
  const ending = join(f.root, "content/slides/ending.md");
  const source = "```markdown\n### Ignore {#example}\n```\n" + SLIDES.trimEnd();
  writeFileSync(f.slides, source);
  splitSlidesFile(f.slides);
  assert.equal(readSlidesMarkdown(f.slides), source);
  const manifest = readFileSync(f.slides, "utf8");
  const first = readFileSync(opening, "utf8");
  const updated = source.replace("A useful ending", "New ending");
  writeSlidesMarkdown(f.slides, updated, source);
  assert.notEqual(readSlidesMarkdown(f.slides), source, "a changed slide fragment differs from the original Markdown");
  assert.throws(() => writeSlidesMarkdown(f.slides, source.replace("A portable opening", "New opening"), source), /sources changed/);
  assert.equal(readFileSync(f.slides, "utf8"), manifest);
  assert.equal(readFileSync(opening, "utf8"), first);
  const last = readFileSync(ending, "utf8");
  assert.match(last, /^### New ending/);
  const reordered = source.slice(0, source.indexOf(first)) + last + "\n\n" + first;
  writeSlidesMarkdown(f.slides, reordered, updated);
  assert.notEqual(readSlidesMarkdown(f.slides), updated, "a reordered slide index differs from the original Markdown");
  assert.deepEqual(loadSlides(pathToFileURL(f.slides)).map(s => s.id), ["ending", "opening"]);
  assert.equal(readFileSync(ending, "utf8"), last);
  assert.equal(readFileSync(opening, "utf8"), first);
});

test("split decks validate Learning across files and report physical source lines on rerun", t => {
  const f = fixture(t);
  const source = SLIDES.replace("### A useful", "#### Learning\n\nteaches:\n  - build\n\n### A useful") +
    "\n#### Learning\n\nrequires:\n  - build\n";
  writeFileSync(f.slides, source);
  splitSlidesFile(f.slides);
  assert.deepEqual(loadSlides(f.slides)[1].learning.requires, ["build"]);
  splitSlidesFile(f.slides);
  const ending = join(f.root, "content/slides/ending.md");
  const invalid = readFileSync(ending, "utf8").replace("  - build", "  - missing");
  writeFileSync(ending, invalid);
  assert.throws(() => splitSlidesFile(f.slides), /ending\.md:19: unknown competency "missing"/);
});

test("migration refuses collisions before writing, and the index rejects mismatched or unsafe links", t => {
  const f = fixture(t);
  const existing = f.put("content/slides/ending.md", "keep this");
  assert.throws(() => splitSlidesFile(f.slides), /Refusing to overwrite/);
  assert.equal(readFileSync(f.slides, "utf8"), SLIDES);
  assert.equal(readFileSync(existing, "utf8"), "keep this");
  rmSync(existing);
  splitSlidesFile(f.slides);
  const manifest = readFileSync(f.slides, "utf8");
  writeFileSync(existing, readFileSync(join(dirname(existing), "opening.md")));
  assert.throws(() => loadSlides(f.slides), /ending.md: expected exactly one slide/);
  writeFileSync(f.slides, manifest.replace("slides/ending.md", "../ending.md"));
  assert.throws(() => loadSlides(f.slides), /invalid or duplicate slide link/);
});

function vendor(f) {
  const dir = join(f.root, ".agents/skills/cracktro/build");
  mkdirSync(dir, { recursive: true });
  const { files } = JSON.parse(readFileSync(join(HERE, "package.json"), "utf8"));
  for (const name of [...files, "package.json"]) {
    copyFileSync(join(HERE, name), join(dir, name));
  }
  return dir;
}

async function serve(t, middleware) {
  const server = createServer((req, res) => {
    middleware(req, res, error => {
      res.statusCode = error ? 500 : 404;
      res.end(error ? error.message : "host fallback");
    });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test("JSON sources generate compatible scripts in build output and dev without writing source JavaScript", async t => {
  const f = fixture(t);
  const slides = loadSlides(f.slides);
  const voice = { version: 1, config: "test", slides: { opening: ["abcd", 1] } };
  f.put(`web/static/${PAGE}captions.json`, renderData(captionsData(slides)));
  f.put(`web/static/${PAGE}voice/index.json`, renderData(voice));
  f.put(`web/output/${PAGE}voice/index.json`, renderData(voice));
  const build = createBuild(f.options);
  const origin = await serve(t, build.middleware);
  const prefix = `${origin}/project/${PAGE}`;
  assert.deepEqual(parseLegacyData(await (await fetch(`${prefix}captions.js`)).text(), "CracktroCaptions"), captionsData(slides));
  assert.deepEqual(parseLegacyData(await (await fetch(`${prefix}voice/index.js`)).text(), "CracktroVoice"), voice);
  assert.equal((await fetch(`${prefix}captions.json`)).headers.get("content-type"), "application/json; charset=utf-8");
  await build.write();
  assert.deepEqual(parseLegacyData(readFileSync(join(dirname(f.output), "voice/index.js"), "utf8"), "CracktroVoice"), voice);
  assert.deepEqual(JSON.parse(readFileSync(join(dirname(f.output), "captions.json"), "utf8")), captionsData(slides));
  assert.equal(existsSync(join(dirname(f.deck), "captions.js")), false);
  assert.equal(existsSync(join(dirname(f.deck), "voice/index.js")), false);
});

test("public API resolves host layout, enhances only output, and is idempotent", async t => {
  const f = fixture(t);
  const build = createBuild(f.options);
  assert.equal(build.config.deck, dirname(f.deck));
  assert.equal(build.config.slidesFile, f.slides);
  assert.equal(build.config.publicDir, join(f.root, "web/static"));
  assert.equal(build.config.page, PAGE);
  assert.equal(build.config.base, "/project/");
  assert.equal(build.config.pageUrl, PAGE_URL);
  const validated = await build.validate();
  assert.equal(validated.slides.length, 2);
  assert.match(validated.html, /#opening  A portable opening/);
  assert.match(validated.html, /"url":"https:\/\/example.test\/project\/talks\/portable\/#ending"/);
  assert.match(validated.html, /"@type":"WebSite","name":"The host"/);
  assert.match(validated.captions, /window.CracktroCaptions = /);
  assert.equal(readFileSync(f.deck, "utf8"), HTML);
  const result = await buildDeck(f.options);
  assert.equal(result.indexFile, f.output);
  assert.match(readFileSync(result.indexFile, "utf8"), /<body data-built>/);
  assert.equal(readFileSync(result.captionsFile, "utf8"), result.captions);
  assert.equal((await buildDeck(f.options)).html, result.html);
  assert.equal(readFileSync(f.deck, "utf8"), HTML);
  await assert.rejects(() => build.write("web/static"), /must not overwrite the source deck/);
});

test("build/check warn on stale tour/band ids and source captions but still generate fresh output", async t => {
  const f = fixture(t);
  const deckSource = `
    const BANDS = { retired: ["Retired", "", "deleted-header"], templated: { title: "Templated", id: "gone-header", icon: ICON } };
    const TOURS = {
      short: { slides: ["opening", "deleted-slide"], bands: ["intro", "deleted-band"] },
      aliases: { s: ["ending"], b: ["finale"] },
      computed: { slides: globalThis.mustNotRun() },
    };
    CracktroDeck.slide({ id: "opening", build: () => ({ group: "intro", el: h("section", { id: "opening-panel" }) }) });
    CracktroDeck.slide({ id: "ending", build: () => { return { group: "finale", el: h("section", { id: "ending-panel" }) }; } });
  `;
  const sourceDeck = f.put(`web/static/${PAGE}deck.js`, deckSource);
  const sourceCaptions = f.put(`web/static/${PAGE}captions.js`, "window.CracktroCaptions = {};\n");
  const warnings = [];
  const build = createBuild({ ...f.options, warn: message => warnings.push(message) });
  const result = await build.validate();
  assert.match(warnings.join("\n"), /tour "short" names unknown slide ids: deleted-slide/);
  assert.match(warnings.join("\n"), /tour "short" names unknown band ids: deleted-band/);
  assert.match(warnings.join("\n"), /band "retired" names unknown header slide id: deleted-header/);
  assert.match(warnings.join("\n"), /band "retired" matches no slide/);
  assert.match(warnings.join("\n"), /band "templated" names unknown header slide id: gone-header/);
  assert.match(warnings.join("\n"), /tour "computed" slides cannot be checked statically/);
  assert.match(warnings.join("\n"), /stale source captions\.js.*content[\\/]talk\.md.*scaffold\.mjs --reading/);
  assert.doesNotMatch(warnings.join("\n"), /tour "aliases"/);
  assert.deepEqual(result.order, [{ band: "intro", slides: ["opening"] }, { band: "finale", slides: ["ending"] }]);
  const warningCount = warnings.length;
  const output = await build.write();
  assert.equal(warnings.length, warningCount, "the same adapter does not repeat unchanged diagnostics");
  assert.equal(readFileSync(output.captionsFile, "utf8"), renderCaptions(result.slides));
  assert.equal(readFileSync(sourceCaptions, "utf8"), "window.CracktroCaptions = {};\n");
  assert.equal(readFileSync(sourceDeck, "utf8"), deckSource);
  const cli = spawnSync(process.execPath, [join(vendor(f), "cli.mjs"), "--check"], { cwd: f.root, encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  assert.match(cli.stderr, /tour "short" names unknown slide ids/);
  assert.match(cli.stderr, /stale source captions.js/);
  assert.match(cli.stdout, /slide order.*\n  intro -> #opening\n  finale -> #ending/);
});

test("source-caption staleness compares generated data, not comments, formatting or timestamps", async t => {
  const f = fixture(t);
  const warnings = [];
  const build = createBuild({ ...f.options, warn: message => warnings.push(message) });
  const { captions } = await build.validate();
  const data = JSON.parse(/window.CracktroCaptions = ([\s\S]*);\n/.exec(captions)[1]);
  const source = f.put(`web/static/${PAGE}captions.js`, `// Different generator comment\r\nwindow.CracktroCaptions = ${JSON.stringify(data, null, 2)};\r\n`);
  await build.validate();
  assert.deepEqual(warnings, []);
  for (const meta of Object.values(data.reading)) delete meta.preview;
  writeFileSync(source, `window.CracktroCaptions = ${JSON.stringify(data)};\n`);
  await build.validate();
  assert.deepEqual(warnings, [], "existing decks without generated previews are still current");
  writeFileSync(f.slides, SLIDES.replace("The deck is a static page.", "The content changed."));
  await build.validate();
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /stale source captions.js/);
  assert.doesNotMatch(readFileSync(source, "utf8"), /The content changed/);
});

test("standalone API needs no layout or whole skill", async t => {
  const placement = encodeURIComponent(JSON.stringify({ slides: [["opening", { group: "saved" }]] }));
  const html = HTML.replace("</head>", `<meta name="cracktro-slide-placement" content="${placement}">\n</head>`);
  const f = fixture(t, { layout: false, html });
  f.put(`web/static/${PAGE}deck.js`, 'CracktroDeck.slide({ id: "opening", build: () => ({ group: "original" }) });');
  const standalone = await import(pathToFileURL(join(vendor(f), "index.js")).href);
  const build = standalone.createBuild({
    root: f.root,
    publicDir: "web/static",
    page: PAGE,
    slides: "content/talk.md",
    outDir: "web/output",
    site: "https://example.test",
    base: "/project",
  });
  assert.equal(build.config.pageUrl, PAGE_URL);
  const result = await build.write();
  assert.equal(result.slides.length, 2);
  assert.deepEqual(result.order, [{ band: "saved", slides: ["opening", "ending"] }]);
  assert.equal(readFileSync(f.deck, "utf8"), html);
});

test("standalone package exports resolve from only the production file whitelist", t => {
  const f = fixture(t);
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { buildDeck, createBuild } from "cracktro-build";
    import vite from "cracktro-build/vite";
    import astro from "cracktro-build/astro";
    import { parseSlides } from "cracktro-build/slides";
    import { loadLayout } from "cracktro-build/layout";
    for (const fn of [buildDeck, createBuild, vite, astro, parseSlides, loadLayout]) assert.equal(typeof fn, "function");
  `], { cwd: vendor(f), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

test("explicit root wins over the source skill's unrelated layout", async t => {
  const f = fixture(t);
  const standalone = await import(pathToFileURL(join(vendor(f), "index.js")).href);
  const result = await standalone.buildDeck(f.options);
  assert.equal(result.indexFile, f.output);
  assert.match(result.html, /A portable opening/);
  assert.doesNotMatch(result.html, /gh-aw/);
});

test("default layout and slide loading prefer cwd over a different configured skill repository", t => {
  const source = fixture(t);
  const host = fixture(t);
  writeFileSync(host.slides, SLIDES.replace("A portable opening", "The current host"));
  const moduleUrl = pathToFileURL(join(vendor(source), "index.js")).href;
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import { loadLayout, loadSlides } from ${JSON.stringify(moduleUrl)};
    console.log(JSON.stringify({ root: loadLayout().root, heading: loadSlides()[0].heading }));
  `], { cwd: join(host.root, "web"), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { root: host.root, heading: "The current host" });
});

test("validates deployment paths and requires a canonical URL", t => {
  const f = fixture(t, { layout: false });
  const options = { ...f.options, publicDir: "web/static", deck: `web/static/${PAGE}`, slides: "content/talk.md", pageUrl: PAGE_URL };
  for (const page of ["/outside/", "../outside/", "a/../outside/", "a//b/", "a\\b/", "a?b/", "%2e%2e/outside/"]) {
    assert.throws(() => resolveBuildOptions({ ...options, page }), /page must be a relative directory/, page);
  }
  for (const base of ["relative/", "//example.test/", "/a/../b/", "/a?b/"]) {
    assert.throws(() => resolveBuildOptions({ ...options, base }), /base must be an absolute URL path/, base);
  }
  for (const pageUrl of ["relative", "file:///deck/", "https://example.test/deck/#slide", "https://example.test/?q=1"]) {
    assert.throws(() => resolveBuildOptions({ ...options, pageUrl }), /HTTP\(S\)|credentials, query, or fragment/, pageUrl);
  }
  assert.throws(() => resolveBuildOptions({ ...options, deck: "outside" }), /deck must be inside publicDir/);
  assert.throws(() => resolveBuildOptions({ ...options, publicDir: false }), /publicDir.*required/);
  assert.throws(() => resolveBuildOptions({ ...options, pageUrl: undefined }), /provide an absolute HTTP\(S\)/);
  assert.equal(resolveBuildOptions({ ...options, base: "./" }).base, "/");
  assert.equal(resolveBuildOptions({ ...options, base: "https://assets.test/project/" }).base, "/project/");
});

test("offline staging checks every canonical and shortlink rel token", async t => {
  const f = fixture(t, { layout: false });
  const options = {
    root: f.root,
    publicDir: "web/static",
    deck: `web/static/${PAGE}`,
    slides: "content/talk.md",
    outDir: "web/output",
    offline: true,
  };
  const source = HTML.replace(/<link rel="canonical"[^>]*>\r?\n/, "").replaceAll(PAGE_URL, "");
  for (const rel of ['rel=" canonical"', 'rel="alternate canonical"', 'rel="alternate shortlink"', "rel=' alternate SHORTLINK '"]) {
    writeFileSync(f.deck, source.replace("</head>", `<link ${rel} href="https://example.test/">\n</head>`));
    await assert.rejects(createBuild(options).validate(), /without a canonical URL or short link/, rel);
  }
  for (const link of [
    '<link  rel="canonical" href="https://example.test/">',
    '<link\n    href="https://example.test/"\n    rel="shortlink">',
  ]) {
    writeFileSync(f.deck, source.replace("</head>", `${link}\n</head>`));
    await assert.rejects(createBuild(options).validate(), /without a canonical URL or short link/, link);
  }

  writeFileSync(f.deck, source.replace("</head>", '<link href="https://example.test/?q=rel=canonical" rel="alternate">\n</head>'));
  await assert.doesNotReject(createBuild(options).validate());
});

test("publishes a deck at the site root through the API, CLI and dev middleware", async t => {
  const f = fixture(t, { layout: false });
  const url = "https://owner.github.io/repo/";
  const html = HTML.replaceAll(PAGE_URL, url);
  f.put("site/index.html", html);
  f.put("_site/index.html", html.replace("<body>", "<body data-built>"));
  f.put(".github/cracktro.md", `---\ndeck: site\nslides: content/talk.md\nserve: site\nurl: ${url}\n---\n`);
  const build = createBuild({ root: f.root, outDir: "_site", base: "/repo/" });
  assert.equal(build.config.page, "");
  assert.equal(build.config.deck, join(f.root, "site"));
  assert.equal(resolveBuildOptions({ root: f.root, page: "/" }).page, "");
  assert.equal(resolveBuildOptions({ root: f.root, deck: "site", publicDir: "site", pageUrl: url }).page, "");
  await assert.rejects(build.write("site"), /must not overwrite the source deck/);

  const cli = spawnSync(process.execPath, [join(HERE, "cli.mjs"), "--root", f.root, "--out-dir", "_site"], { encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  const built = readFileSync(join(f.root, "_site/index.html"), "utf8");
  assert.match(built, /<body data-built>/);
  assert.match(built, /"url":"https:\/\/owner.github.io\/repo\/#ending"/);
  assert.match(readFileSync(join(f.root, "_site/captions.js"), "utf8"), /Copy the public files/);
  assert.equal(readFileSync(join(f.root, "site/index.html"), "utf8"), html);

  const origin = await serve(t, build.middleware);
  const redirect = await fetch(`${origin}/repo?x=1`, { redirect: "manual" });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), "/repo/?x=1");
  assert.match(await (await fetch(`${origin}/repo/`)).text(), /#opening  A portable opening/);
  assert.match(await (await fetch(`${origin}/repo/captions.js`)).text(), /Copy the public files/);
  assert.equal(await (await fetch(`${origin}/repo/other.js`)).text(), "host fallback");
});

test("adds a layout or CLI short link to output JSON-LD sameAs and a shortlink tag", async t => {
  const f = fixture(t);
  const layout = join(f.root, ".github/cracktro.md");
  writeFileSync(layout, readFileSync(layout, "utf8").replace("---\n", "---\nshort-url: https://gh.io/demo\n"));
  const linkOf = html => [...html.matchAll(/<link rel="shortlink" href="([^"]+)">/g)].map(m => m[1]);
  const ldOf = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).find(d => d["@type"] === "PresentationDigitalDocument");

  const built = await buildDeck(f.options);
  let html = readFileSync(built.indexFile, "utf8");
  assert.deepEqual(linkOf(html), ["https://gh.io/demo"]);
  assert.match(html, /<link rel="canonical"[^>]*>\r?\n<link rel="shortlink"/);
  assert.equal(ldOf(html).sameAs, "https://gh.io/demo");
  await buildDeck(f.options);
  assert.equal(readFileSync(built.indexFile, "utf8"), html, "idempotent");
  assert.doesNotMatch(readFileSync(f.deck, "utf8"), /shortlink/);

  const cli = spawnSync(process.execPath, [join(HERE, "cli.mjs"), "--root", f.root, "--out-dir", "web/output", "--base", "/project/", "--short-url", "https://gh.io/other"], { encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  html = readFileSync(built.indexFile, "utf8");
  assert.deepEqual(linkOf(html), ["https://gh.io/other"]);
  assert.deepEqual(ldOf(html).sameAs, ["https://gh.io/demo", "https://gh.io/other"]);

  for (const shortUrl of ["gh.io/demo", "ftp://gh.io/demo", "https://u:p@gh.io/demo", "https://gh.io/demo#x"]) {
    assert.throws(() => resolveBuildOptions({ ...f.options, shortUrl }), /short-url .* must be an absolute HTTP\(S\) URL/, shortUrl);
  }
});

test("inserts short links using the page line endings", async t => {
  for (const [name, eol] of [["LF", "\n"], ["CRLF", "\r\n"]]) {
    await t.test(`${name} after canonical or before closing head`, async t => {
      const source = HTML.replace(/\r?\n/g, eol);
      const f = fixture(t, { html: source });
      const canonical = `<link rel="canonical" href="${PAGE_URL}">`;
      const short = '<link rel="shortlink" href="https://gh.io/demo">';
      const options = { ...f.options, shortUrl: "https://gh.io/demo" };
      const { html } = await buildDeck(options);
      assert.ok(html.includes(`${canonical}${eol}${short}${eol}`));

      const withoutCanonical = source.replace(canonical + eol, "");
      writeFileSync(f.deck, withoutCanonical);
      writeFileSync(f.output, withoutCanonical);
      const fallback = await buildDeck(options);
      assert.ok(fallback.html.includes(`  ${short}${eol}</head>`));
    });
  }
});

test("normalizes long slash runs in linear time and preserves root base semantics", t => {
  const f = fixture(t);
  const options = { ...f.options, publicDir: "web/static", deck: `web/static/${PAGE}`, slides: "content/talk.md", pageUrl: PAGE_URL };
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { resolveBuildOptions } from ${JSON.stringify(pathToFileURL(join(HERE, "index.js")).href)};
    const options = ${JSON.stringify(options)};
    const slashes = "/".repeat(200_000);
    assert.equal(resolveBuildOptions({ ...options, page: "talks/portable" + slashes }).page, "talks/portable/");
    assert.throws(() => resolveBuildOptions({ ...options, page: "talks/" + slashes + "tail" }), /page must be a relative directory/);
    assert.equal(resolveBuildOptions({ ...options, base: "/project" + slashes }).base, "/project/");
    const interior = "/project/" + slashes + "tail";
    assert.equal(resolveBuildOptions({ ...options, base: interior }).base, interior + "/");
    for (const base of ["/", "", "./"]) assert.equal(resolveBuildOptions({ ...options, base }).base, "/");
    assert.throws(() => resolveBuildOptions({ ...options, base: "//" }), /base must be an absolute URL path/);
  `], { cwd: f.root, encoding: "utf8", timeout: 5000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
});

test("parses whitespace-heavy slide headings and layout lines in linear time", () => {
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { parseSlides } from ${JSON.stringify(pathToFileURL(join(HERE, "slides.js")).href)};
    import { readLayout } from ${JSON.stringify(pathToFileURL(join(HERE, "layout.js")).href)};
    const pad = " \\t".repeat(100_000);
    assert.throws(() => parseSlides("### Title" + pad + "{#t}" + pad + "\\n#### Notes" + pad + "\\nHello\\n"), /missing "#### Summary" for "Title"/);
    assert.throws(() => parseSlides("### " + pad + "x\\n"), /expected "### <Heading> \\{#<id>\\}"/);
    assert.throws(() => parseSlides("### A {#a{#b}\\n"), /invalid Id "a\\{#b" for "A"/);
    assert.deepEqual(readLayout("---\\ndeck:" + pad + "x" + pad + "# note" + pad + "\\nurl:" + pad + "\\n---"), { deck: "x" });
  `], { encoding: "utf8", timeout: 5000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
});

test("source and emitted HTML validation fail without partial metadata writes", async t => {
  const f = fixture(t);
  const build = createBuild(f.options);
  writeFileSync(f.slides, SLIDES.replace("### A useful ending {#ending}", "### A useful ending {#opening}"));
  await assert.rejects(() => build.validate(), /duplicate Id "opening"/);
  await assert.rejects(() => build.write(), /duplicate Id "opening"/);
  assert.match(readFileSync(f.output, "utf8"), /placeholder/);
  writeFileSync(f.slides, SLIDES);
  writeFileSync(f.deck, HTML.replace(PAGE_URL, "https://wrong.test/").replace(`"url":"${PAGE_URL}"`, '"url":"https://wrong.test/"'));
  await assert.rejects(() => build.validate(), /does not match/);
  writeFileSync(f.deck, HTML.replace("@slide-index-end", "@missing-index-end"));
  await assert.rejects(() => build.validate(), /exactly one @slide-index/);
  writeFileSync(f.output, HTML.replace('"@type":"PresentationDigitalDocument"', '"@type":"WebPage"'));
  await assert.rejects(() => build.write(), /exactly one PresentationDigitalDocument/);
  assert.doesNotMatch(readFileSync(f.output, "utf8"), /#opening/);
});

test("dev middleware handles redirects, index aliases, captions, HEAD, and host fallthrough", async t => {
  const f = fixture(t);
  const base = await serve(t, createBuild(f.options).middleware);
  const raw = await fetch(`${base}/project/%2egithub/cracktro-ontology.json?raw`);
  assert.equal(raw.status, 404);
  assert.equal(await raw.text(), "");
  const redirect = await fetch(`${base}/project/talks/portable?mode=kiosk`, { redirect: "manual" });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), "/project/talks/portable/?mode=kiosk");
  const bareRedirect = await fetch(`${base}/talks/portable?mode=kiosk`, { redirect: "manual" });
  assert.equal(bareRedirect.headers.get("location"), "/project/talks/portable/?mode=kiosk");
  for (const path of ["/project/talks/portable/", "/project/talks/portable/index.html?preview=1", "/talks/portable/"]) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.equal(response.headers.get("cache-control"), "no-cache");
    const html = await response.text();
    assert.equal(Number(response.headers.get("content-length")), Buffer.byteLength(html));
    assert.match(html, /#ending  A useful ending/);
  }
  const head = await fetch(`${base}/project/${PAGE}index.html`, { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.ok(Number(head.headers.get("content-length")) > 0);
  assert.equal(await head.text(), "");
  const captions = await fetch(`${base}/project/${PAGE}captions.js?v=1`);
  assert.match(captions.headers.get("content-type"), /text\/javascript/);
  assert.match(await captions.text(), /The deck is a static page/);
  const captionHead = await fetch(`${base}/project/${PAGE}captions.js`, { method: "HEAD" });
  assert.equal(captionHead.status, 200);
  assert.equal(await captionHead.text(), "");
  for (const [path, method] of [["/unrelated/", "GET"], [`/project/${PAGE}`, "POST"], [`/project/${PAGE}deck.js`, "GET"]]) {
    const response = await fetch(`${base}${path}`, { method });
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "host fallback");
  }
  assert.equal(readFileSync(f.deck, "utf8"), HTML);
});

test("dev middleware rereads slides and forwards validation errors to the host", async t => {
  const f = fixture(t);
  const base = await serve(t, createBuild(f.options).middleware);
  writeFileSync(f.slides, SLIDES.replace("The deck is a static page.", "The updated deck is still static."));
  let response = await fetch(`${base}/project/${PAGE}captions.js`);
  assert.match(await response.text(), /The updated deck is still static/);
  writeFileSync(f.slides, SLIDES.replace("### A useful ending {#ending}", "### A useful ending {#opening}"));
  response = await fetch(`${base}/project/${PAGE}index.html`);
  assert.equal(response.status, 500);
  assert.match(await response.text(), /duplicate Id/);
});

test("Vite adapter uses resolved root/publicDir/base/outDir and runs before public middleware", async t => {
  const f = fixture(t);
  const plugin = cracktro();
  assert.equal(plugin.enforce, "pre");
  plugin.configResolved({
    root: join(f.root, "web"),
    publicDir: join(f.root, "web/static"),
    base: "/project/",
    build: { outDir: "output" },
  });
  const watched = [];
  await plugin.buildStart.call({ addWatchFile: file => watched.push(file) });
  assert.deepEqual(watched, [f.slides, f.deck]);
  const events = new Map();
  const reloads = [];
  const middleware = [];
  const watcherAdds = [];
  const server = {
    watcher: {
      add(files) { watcherAdds.push(files); },
      on(event, handler) { events.set(event, handler); },
      off(event, handler) { assert.equal(events.get(event), handler); events.delete(event); },
    },
    middlewares: { use: handler => middleware.push(handler) },
    ws: { send: message => reloads.push(message) },
    httpServer: { once: (event, handler) => events.set(event, handler) },
    transformIndexHtml() { assert.fail("public deck asset paths must not be transformed by Vite"); },
  };
  assert.equal(await plugin.configureServer(server), undefined, "must register directly, not after Vite's static handler");
  assert.deepEqual(watcherAdds, [[f.slides, f.deck], [join(dirname(f.deck), "localization.json")]]);
  assert.equal(middleware.length, 1);
  const base = await serve(t, middleware[0]);
  const response = await fetch(`${base}/project/${PAGE}`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<head>\n<script type="module" src="\/project\/@vite\/client"><\/script>/);
  assert.match(html, /<script type="module" src="\.\/captions.js"><\/script>/);
  assert.match(html, /#opening  A portable opening/);
  const captionResponse = await fetch(`${base}/project/${PAGE}captions.js`);
  assert.doesNotMatch(await captionResponse.text(), /@vite\/client/);
  events.get("change")(f.slides);
  events.get("change")(f.deck);
  events.get("change")(join(f.root, "unrelated.md"));
  assert.deepEqual(reloads, [
    { type: "full-reload", path: "/project/talks/portable/" },
    { type: "full-reload", path: "/project/talks/portable/" },
  ]);
  const resourceDir = relative(f.root, dirname(f.deck));
  f.put(`${resourceDir}/localization.json`, JSON.stringify({
    version: 1, defaultLocale: "en", locales: { en: { label: "English", file: "locales/en.json" } },
  }));
  const resource = f.put(`${resourceDir}/locales/en.json`, '{"title":"Welcome"}');
  events.get("add")(join(dirname(f.deck), "localization.json"));
  assert.deepEqual(watcherAdds.at(-1), [join(dirname(f.deck), "localization.json"), resource]);
  events.get("change")(resource);
  assert.equal(reloads.length, 4);
  assert.match(await (await fetch(`${base}/project/${PAGE}`)).text(), /cracktro-localization/);
  events.get("close")();
  assert.equal(events.has("change"), false);
  await plugin.writeBundle();
  assert.match(readFileSync(f.output, "utf8"), /#opening  A portable opening/);
  assert.doesNotMatch(readFileSync(f.output, "utf8"), /@vite\/client/);
  assert.match(readFileSync(join(dirname(f.output), "captions.js"), "utf8"), /window.CracktroCaptions/);
});

test("Vite adapter supports explicit layout-free settings and fails early on malformed source", async t => {
  const f = fixture(t, { layout: false });
  const plugin = cracktro({ root: f.root, deck: `web/static/${PAGE}`, slides: "content/talk.md", pageUrl: PAGE_URL });
  plugin.configResolved({
    root: join(f.root, "web"),
    publicDir: join(f.root, "web/static"),
    base: "/project/",
    build: { outDir: "output" },
  });
  writeFileSync(f.slides, "invalid slides");
  await assert.rejects(() => plugin.buildStart.call({ addWatchFile() {} }), /no slides/);
  await assert.rejects(() => plugin.configureServer({ middlewares: { use() { assert.fail("must validate first"); } } }), /no slides/);
});

test("vendored Node CLI discovers .agents host layout from cwd and runs after any build", t => {
  const f = fixture(t);
  const cli = join(vendor(f), "cli.mjs");
  let result = spawnSync(process.execPath, [cli, "--base", "/project/", "--out-dir", "web/output", "--check"], { cwd: join(f.root, "web"), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /validated 2 slides/);
  assert.match(readFileSync(f.output, "utf8"), /placeholder/);
  result = spawnSync(process.execPath, [cli, "--base", "/project/", "--out-dir", "web/output"], { cwd: join(f.root, "web"), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /enhanced .*generated .*captions.js \(2 slides\)/);
  assert.match(readFileSync(f.output, "utf8"), /#ending/);
  assert.equal(readFileSync(f.deck, "utf8"), HTML);
  assert.equal(relative(f.root, f.output), join("web", "output", PAGE, "index.html"));
});

test("CLI exposes help, rejects bad flags, and fails on invalid canonical slides", t => {
  const f = fixture(t);
  const cli = join(HERE, "cli.mjs");
  for (const args of [["--unknown"], ["--out-dir"], ["--out-dir", "--check"]]) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd: f.root, encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /unknown option|needs a value/);
  }
  const help = spawnSync(process.execPath, [cli, "--help"], { cwd: f.root, encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /--public-dir/);
  writeFileSync(f.slides, "invalid slides");
  const result = spawnSync(process.execPath, [cli, "--out-dir", "web/output"], { cwd: f.root, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no slides/);
  assert.match(readFileSync(f.output, "utf8"), /placeholder/);
});

test("existing Astro integration remains usable from an .agents installation", t => {
  const f = fixture(t);
  sharedOntology(f);
  f.put(`web/static/${PAGE}captions.json`, renderData(captionsData(loadSlides(f.slides))));
  f.put(`web/static/${PAGE}voice/index.json`, JSON.stringify({ version: 1, slides: {} }));
  f.put(`web/output/${PAGE}voice/index.json`, JSON.stringify({ version: 1, slides: {} }));
  const moduleUrl = pathToFileURL(join(vendor(f), "integration.js")).href;
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { pathToFileURL } from "node:url";
    import astroMetadata from ${JSON.stringify(moduleUrl)};
    const root = process.cwd();
    const integration = astroMetadata();
    let devPlugin;
    integration.hooks["astro:config:setup"]({
      config: { root: pathToFileURL(root + "/"), publicDir: pathToFileURL(root + "/web/static/"), site: "https://example.test", base: "/project/" },
      updateConfig: config => { devPlugin = config.vite.plugins[0]; },
    });
    assert.equal(devPlugin.apply, "serve");
    const handlers = [];
    devPlugin.configureServer({ middlewares: { use: handler => handlers.push(handler) } });
    let body;
    await handlers[0](
      { method: "GET", url: "/project/talks/portable/" },
      { setHeader() {}, end(value) { body = value; } },
      error => { throw error || new Error("unexpected fallthrough"); }
    );
    assert.match(body, /#opening  A portable opening/);
    await handlers[0](
      { method: "GET", url: "/project/talks/portable/voice/index.js" },
      { setHeader() {}, end(value) { body = value; } },
      error => { throw error || new Error("unexpected fallthrough"); }
    );
    assert.match(body, /window.CracktroVoice/);
    const logs = [];
    await integration.hooks["astro:build:done"]({ dir: pathToFileURL(root + "/web/output/"), logger: { info: message => logs.push(message) } });
    assert.equal(logs.length, 2);
  `], { cwd: f.root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(readFileSync(f.output, "utf8"), /#ending/);
  assert.match(readFileSync(f.output, "utf8"), /cracktro-ontology/);
  assert.match(readFileSync(join(dirname(f.output), "captions.js"), "utf8"), /window.CracktroCaptions/);
  assert.ok(existsSync(join(dirname(f.output), "captions.json")));
  assert.match(readFileSync(join(dirname(f.output), "voice/index.js"), "utf8"), /window.CracktroVoice/);
  assert.equal(readFileSync(f.deck, "utf8"), HTML);
});
