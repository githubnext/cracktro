import { test } from "node:test";
import assert from "node:assert/strict";
import { inspectDeck, parseDeckMetadata, syncPreviewRoutes } from "./deck.js";
import { loadSlides } from "./slides.js";
import { fileURLToPath } from "node:url";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("extracts literals without treating comments or quoted examples as source", () => {
  const parsed = parseDeckMetadata(`
    // const TOURS = { fake: { slides: ["deleted"] } };
    const example = 'const BANDS = { fake: ["", "", "deleted"] };';
    const css = \`const TOURS = { fake: { slides: ["deleted"] } };\`;
    const interpolated = \`example \${\`const TOURS = { fake: { slides: ["deleted"] } };\`}\`;
    const expression = /const TOURS = { fake: { slides: ["deleted"] } };/;
    const BANDS = {
      "with-dash": ['A \\'title\\'', "Subtitle } //", "header"],
    };
    let TOURS = {
      short: { title: "Short", slides: ['opening', "end\\u0069ng"], bands: ["with-dash"], },
    };
    window.CracktroDeck.slide({
      id: "opening",
      build: () => { return { group: "intro" }; },
    });
    out.push({ id: "ending", group: "finale" });
  `);
  assert.deepEqual(parsed.bands, { "with-dash": ["A 'title'", "Subtitle } //", "header"] });
  assert.deepEqual(parsed.tours, { short: { title: "Short", slides: ["opening", "ending"], bands: ["with-dash"] } });
  assert.deepEqual(parsed.groups, { opening: "intro", ending: "finale" });
});

test("dynamic metadata is never executed or mistaken for a literal prefix", () => {
  let called = false;
  globalThis.cracktroDiagnosticProbe = () => { called = true; return ["ending"]; };
  try {
    const metadata = parseDeckMetadata(`
      const TOURS = {
        safe: { slides: ["opening"] },
        dynamic: { slides: globalThis.cracktroDiagnosticProbe() },
        prefixed: { slides: ["opening"].concat(globalThis.cracktroDiagnosticProbe()) },
      };
      const BANDS = globalThis.cracktroDiagnosticProbe();
    `);
    assert.equal(called, false);
    assert.deepEqual(metadata.tours.safe.slides, ["opening"]);
    assert.equal(typeof metadata.tours.dynamic.slides, "symbol");
    assert.equal(typeof metadata.tours.prefixed.slides, "symbol");
    assert.equal(typeof metadata.bands, "symbol");
    assert.equal(typeof parseDeckMetadata('const TOURS = { short: { slides: ["old"] } } || globalThis.cracktroDiagnosticProbe();').tours, "symbol");
    assert.equal(called, false);
  } finally {
    delete globalThis.cracktroDiagnosticProbe;
  }
});

test("direct slide/module ids take precedence over nested DOM/data ids and groups", () => {
  const parsed = parseDeckMetadata(`
    CracktroDeck.slide({
      id: "opening",
      build: () => ({
        group: "intro",
        el: h("section", { id: "opening-panel" }),
        data: { id: "opening-data", items: [{ id: "nested-item" }] },
        render: () => ({ group: "not-a-band" }),
      }),
    });
    CracktroDeck.slide({
      id: "ending",
      build: () => {
        const data = { id: "ending-data", settings: { group: "not-a-band" } };
        return {
          group: "finale",
          el: h("section", { id: "ending-panel" }),
          data,
        };
      },
    });
    out.push({
      id: "result",
      group: "core",
      el: h("section", { id: "result-panel" }),
      data: { id: "result-data", settings: { group: "not-a-band" } },
    });
  `);
  assert.deepEqual(parsed.groups, { opening: "intro", ending: "finale", result: "core" });
});

test("slide placements distinguish unknown groups from absent and literal groups", () => {
  const { groups } = parseDeckMetadata(`
    out.push({ id: "dynamic", group: selected });
    CracktroDeck.slide({ id: "short", build: () => ({ el, group }) });
    CracktroDeck.slide({ id: "sim", build() {
      return window.CracktroSim.attach({ group: "core", el: make(h, group, title) }, options);
    } });
    const other = { id: "panel" };
  `);
  assert.equal(typeof groups.dynamic, "symbol");
  assert.equal(typeof groups.short, "symbol");
  assert.equal(groups.sim, "core");
  assert.equal(groups.panel, undefined);
});

test("preview routes require a final literal placement on the returned slide", t => {
  const dir = mkdtempSync(join(tmpdir(), "preview-routes-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "deck"));
  const builders = {
    direct: `build: ({ h }) => ({ group: "main", key: "a", el: h("section", { ...attrs }) })`,
    stepped: `build({ stepper }) { return { group: "main", under: "a", ...stepper(2, { el }), el }; }`,
    alias: `build({ reveal }) { const st = reveal(el, 2); return { group: "main", ...st, el, enter() { st.enter(); } }; }`,
    spread: `build() { return { group: "main", ...placement, el }; }`,
    before: `build() { return { ...placement, group: "main", el }; }`,
    computed: `build() { return { group: "main", [field]: value, el }; }`,
    changed: `build() { const slide = { id: "changed", group: "main", el }; slide.group = other; return slide; }`,
    mutated: `build({ stepper }) { const st = stepper(1); st.under = other; return { group: "main", ...st, el }; }`,
    fake: `build() { const stepper = () => placement; return { group: "main", ...stepper(), el }; }`,
    branch: `build() { if (other) { return other; } return { group: "main", el }; }`,
  };
  const slides = Object.entries(builders).map(([id, build]) => {
    writeFileSync(join(dir, "deck", `${id}.js`), `CracktroDeck.slide({ id: "${id}", ${build} });`);
    return { id };
  });
  const html = syncPreviewRoutes("<title>Deck</title>", dir, slides);
  assert.deepEqual(JSON.parse(decodeURIComponent(html.match(/content="([^"]+)"/)[1])), [
    ["direct", { group: "main", key: "a" }],
    ["stepped", { group: "main", under: "a" }],
    ["alias", { group: "main" }],
  ]);
});

test("literal search routes exclude decorative text and defer dynamic expressions", t => {
  const dir = mkdtempSync(join(tmpdir(), "preview-search-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "deck"));
  const slides = ["literal", "dynamic", "computed"].map(id => ({ id }));
  for (const { id } of slides) writeFileSync(join(dir, "deck", `${id}.js`), `
    CracktroDeck.slide({ id: "${id}", build: ({ h }) => ({
      group: "main", notes: ${id === "computed" ? "getNotes()" : '"Speaker\\nnotes"'},
      el: h("section", {}, h("h2", {}, "All ", h("em", {}, "aboard")),
        h("i", { "aria-hidden": "true" }, "decoration"), h("style", {}, "CSS"),
        h("p", {}, ${id === "dynamic" ? "getText()" : '"A  <needle>"'})),
    }) });`);
  const html = syncPreviewRoutes("<title>Deck</title>", dir, slides);
  const routes = new Map(JSON.parse(decodeURIComponent(html.match(/content="([^"]+)"/)[1])));
  assert.deepEqual(routes.get("literal").search, {
    title: "All aboard", body: "All aboard A <needle>", notes: "Speaker notes",
  });
  assert.equal(routes.get("dynamic").search, undefined);
  assert.equal(routes.get("computed").search, undefined);
  assert.equal(syncPreviewRoutes(html, dir, slides), html);
});

test("warns when a short tour stops on band header slides", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-tours-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const core = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"];
  writeFileSync(join(dir, "deck.js"), `
    const BANDS = { core: ["Core", "", "core-header"], more: ["More", "", "more-header"] };
    const TOURS = {
      headed: { slides: ["opening", "core-header", "c1"] },
      banded: { bands: ["core"] },
      content: { slides: ["opening", "c1", "m1"] },
      intro: { bands: ["intro"] },
      long: { slides: ["opening", ${core.map(id => `"${id}"`).join(", ")}], bands: ["more"] },
    };
    out.push({ id: "opening", group: "intro" });
    ${core.map(id => `out.push({ id: "${id}", group: "core" });`).join("\n    ")}
    out.push({ id: "m1", group: "more" });
    out.push({ id: "m2", group: "more" });
  `);
  const ids = ["opening", "core-header", ...core, "more-header", "m1", "m2"];
  const text = inspectDeck(dir, ids.map(id => ({ id, summary: "" }))).warnings.join("\n");
  assert.match(text, /tour "headed" stops on band header slides: core-header; list content slide ids instead/);
  assert.match(text, /tour "banded" has 9 stops and its bands bring band header slides \(core\); list content slide ids/);
  assert.doesNotMatch(text, /tour "(content|intro|long)"/, "content-only, header-less and long band tours pass");
});

test("only whole display-title prefixes in the slide's own band warn", t => {
  const dir = mkdtempSync(join(tmpdir(), "cracktro-headings-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "deck.js"), `
    const BANDS = { core: ["Build tools", "", "header"], next: { title: "A" } };
    out.push({ id: "exact", group: "next" });
  `);
  const { warnings } = inspectDeck(dir, [
    { id: "header", heading: "Build tools" },
    { id: "prefix", heading: "BUILD  tools: faster releases" },
    { id: "later", heading: "We build tools" },
    { id: "exact", heading: "A" },
    { id: "word", heading: "A faster release" },
    { id: "longer", heading: "Automation wins" },
    { id: "other", heading: "Build tools for teams" },
  ]);
  assert.deepEqual(warnings.map(w => w.split(":")[0]), ["#prefix", "#exact", "#word"]);
});

test("the shipped starter resolves band headers and slide groups in canonical order", () => {
  const dir = fileURLToPath(new URL("../starter/", import.meta.url));
  const slides = loadSlides(new URL("../starter/slides.md", import.meta.url));
  const result = inspectDeck(dir, slides);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.order.map(({ band }) => band), ["intro", "features", "build", "cite", "move", "show", "finale"]);
  assert.deepEqual(result.order.flatMap(({ slides }) => slides), slides.map(({ id }) => id));
  assert.deepEqual(result.order[0].slides, ["title"]);
  assert.deepEqual(result.order.at(-1).slides, ["make-it-yours"]);
  assert.equal(result.order[1].slides[0], "features", "generated header belongs to the id, not its display title");
});
