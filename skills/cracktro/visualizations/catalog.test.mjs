import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import Viz from "../engine/viz.js";
import studies from "./examples/studies.mjs";

const require = createRequire(import.meta.url);
const engines = new Map(Viz.engines.map(id => [id, require(`../engine/${id === "plot" ? "plot" : `viz-${id}`}.js`)]));
const catalog = new URL("../visualization-engines.md", import.meta.url);

test("the catalog's JSON inputs compute portable scenes; all guides and references resolve locally or cite publications", () => {
  const source = readFileSync(catalog, "utf8");
  const examples = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(source)[1]);
  assert.deepEqual(Object.keys(examples).sort(), [...engines.keys()].sort());
  for (const [id, engine] of engines) {
    const input = examples[id], result = Viz.validate(engine.layout(input));
    assert.ok(result.marks.length, id);
    assert.deepEqual(JSON.parse(JSON.stringify(result)), engine.layout(structuredClone(input)), id);
    assert.ok(source.includes(`](visualizations/${id}.md)`), id);
  }
  for (const file of [catalog, ...Viz.engines.map(id => new URL(`${id}.md`, import.meta.url))]) {
    const text = readFileSync(file, "utf8");
    for (const [,target] of text.matchAll(/\]\(([^)]+)\)/g)) {
      const url = new URL(target, file);
      if (url.protocol === "file:") assert.ok(existsSync(url), `${file}: missing ${target}`);
      else assert.equal(url.protocol, "https:", target);
    }
    if (file === catalog) continue;
    const references = text.split(/^## (?:Primary references|References)$/m)[1];
    assert.match(references, /https:\/\/doi\.org\/10\.\d{4,9}\/\S+/i, file.pathname);
    assert.match(references, /\((?:18|19|20)\d\d\)/, file.pathname);
  }
});

test("every laboratory control produces valid endpoints and intermediate geometry across its range", () => {
  assert.deepEqual(studies.map(s => s.engine).sort(), [...engines.keys()].sort());
  for (const { engine, views, control: [, min, max, step] } of studies) {
    const { layout } = engines.get(engine);
    const results = new Set();
    for (let i = 0; i <= Math.round((max - min) / step); i++) {
      const value = +(min + i * step).toPrecision(12);
      const states = views(value).map(v => Viz.validate(layout(v.config)));
      assert.equal(states.length, 3, engine);
      results.add(JSON.stringify(states.map(s => s.marks)));
      for (const [j, state] of states.entries()) {
        assert.ok(state.marks.length, `${engine} at ${value}, view ${j}`);
        if (j) Viz.validate(Viz.interpolate(states[j - 1], state, .5));
      }
    }
    assert.ok(results.size > 1, `${engine} has an effectful parameter`);
  }
});
