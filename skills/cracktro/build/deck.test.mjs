import { test } from "node:test";
import assert from "node:assert/strict";
import { inspectDeck, parseDeckMetadata } from "./deck.js";
import { loadSlides } from "./slides.js";
import { fileURLToPath } from "node:url";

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

test("the shipped starter resolves band headers and slide groups in canonical order", () => {
  const dir = fileURLToPath(new URL("../starter/", import.meta.url));
  const slides = loadSlides(new URL("../starter/slides.md", import.meta.url));
  const result = inspectDeck(dir, slides);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.order.map(({ band }) => band), ["intro", "features", "build", "move", "show", "finale"]);
  assert.deepEqual(result.order.flatMap(({ slides }) => slides), slides.map(({ id }) => id));
  assert.deepEqual(result.order[0].slides, ["title"]);
  assert.deepEqual(result.order.at(-1).slides, ["make-it-yours"]);
  assert.equal(result.order[1].slides[0], "features", "generated header belongs to the id, not its display title");
});
