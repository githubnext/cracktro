import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { upgradeGraph } from "./upgrade-graph.mjs";

function convert(source) {
  const result = upgradeGraph(source);
  assert.notEqual(result.source, source, JSON.stringify(result.manual));
  const check = spawnSync(process.execPath, ["--check"], { input: result.source, encoding: "utf8" });
  assert.equal(check.status, 0, check.stderr);
  const again = upgradeGraph(result.source);
  assert.equal(again.source, result.source);
  assert.deepEqual(again.changes, []);
  return result;
}

test("flatten animation timing and inputs without touching nested CSS, non-slide graph data or hook behavior", () => {
  const data = `const other = { loop: 42, graph: { version: 1, operators: { x: { op: "Loop" } } }, ambient: true };
const pattern = /loop: \\{.*\\}/;
const sample = "CracktroDeck.slide({ loop: 1 })";
const graph = () => ({ experience: { loop: 100 } });`;
  const hook = "tick(t, frame) { panel.tick(t, frame); }";
  const result = convert(`${data}
window.CracktroDeck.slide({
  id: "wave", css: \`.a { color: var(--x) } /* loop: 9 */\`,
  build({h}) {
    const el = h("div", { ambient: true, loop: 88 });
    return { el, group: "main", loop: { // clocks
      cues: { glow: { duration: 600, delay: 50, bezier: [0, .2, .5, 1] }, },
      bindings: { /* seconds */ "--wave": "t", }, stillMs: 420,
    }, ambient: "pulse", ambientInputs() { return { "--x": 1 }; }, ${hook} };
  },
});`);
  assert.equal(result.source.startsWith(data), true);
  for (const part of ["// clocks", "/* seconds */", "/* loop: 9 */", "{ ambient: true, loop: 88 }", hook,
    "inputs() { return { \"--x\": 1 }; }", "graph:", "signals:", "glow: { duration: 600, delay: 50, bezier: [0, .2, .5, 1] }",
    "stillMs: 420", '"wave": "t"', 'ambient: "pulse"']) assert.ok(result.source.includes(part), part);
  assert.doesNotMatch(result.source, /ambientInputs|bindings:|cues:/);
  assert.match(result.manual[0].reason, /tick/);
});

test("only update the native graph protocol and Loop operator, not tracks, shaders, or operator versions", () => {
  const { source, manual } = convert(`CracktroDeck.slide({
    id: "native", experience: {
      graph: { version: 1, root: "hero", operators: {
        hero: { op: 'Loop', version: 1, params: { host: true }, context: { "--wave": "track:wave" } },
      }, tracks: { version: 1, tracks: {} }, cycleMs: 5000 },
      shader: { shader: { nodes: { x: { op: "Loop" } } } }, soundtrack: false,
    }, build: ({h}) => ({ group: "dark", el: h("section", { ambient: true }) }),
  });`);
  assert.deepEqual(manual, []);
  assert.doesNotMatch(source, /experience:/);
  assert.match(source, /graph:\s*\{\s*version: 2/);
  assert.match(source, /op: 'Host', version: 1/);
  assert.match(source, /tracks: \{ version: 1/);
  assert.match(source, /nodes: \{ x: \{ op: "Loop"/);
  assert.match(source, /soundtrack: false/);
});

test("migrate numeric and nested shorthand, legacy file branches and literal deck arrays", () => {
  const nested = convert(`CracktroDeck.slide({ id: "nested", loop: { graph: { version: 1,
    operators: { root: { op: "Loop" } }, slides: [{ id: "a", root: "root", start: 0, duration: 2 }] },
    tracks: { version: 1, bpm: 60, rowsPerBeat: 4, tracks: {} } }, build });`);
  assert.match(nested.source, /graph: \{\s*version: 2/);
  assert.match(nested.source, /op: "Host"/);
  const result = convert(`CracktroDeck.create({ loopFor(slide) { return slide.delay; }, slides() { return [
    { group: "dark", el, loop: 600 },
    { group: "dark", el, experience: { loop: 800, soundtrack: layers, sim } },
    { group: "dark", el, loop: "legacy", tick(t) { paint(t); } },
    { group: "dark", el, ...(file ? { loop: "legacy" } : { loop: { bindings: { "--w": "t" } } }) },
  ]; } });`);
  assert.match(result.source, /graph: 600/);
  assert.match(result.source, /progress: 800/);
  assert.match(result.source, /soundtrack: layers, sim/);
  assert.match(result.source, /file \? \{\} : \{ graph:/);
  assert.match(result.source, /tick\(t\) \{ paint\(t\); \}/);
  assert.doesNotMatch(result.source, /legacy|\bloop:/);
  assert.match(result.manual[0].reason, /loopFor/);
});

test("adopt simple simulation, shader and 3D adapters without duplicating attachment", () => {
  const { source, manual } = convert(`CracktroDeck.slide({ id: "sim", build() {
    return CracktroSim.attach({ el, group, loop: 300 }, { sims: { q: model }, ready() { repaint(); } });
  } });
  CracktroDeck.slide({ id: "field", build: () => ({ el, group, ...CracktroDeck.shader(el, { shader: "flow" }, { host }) }) });
  window.CracktroDeck.slide({ id: "gate", build: () => ({ el, group, ...window.CracktroDeck.scene3D(el, { objects: [] }) }) });`);
  assert.deepEqual(manual, []);
  assert.doesNotMatch(source, /attach\(|\.\.\.|\bloop:/);
  assert.match(source, /sim: \{ sims: \{ q: model \}, ready\(\) \{ repaint\(\); \}/);
  assert.match(source, /shader: \{ host,\s*shader: "flow"/);
  assert.match(source, /scene3D: \{ objects: \[\] \}/);
});

test("move literal slide scores together or leave ambiguous ownership intact", () => {
  const input = `CracktroDeck.create({ sound: CracktroDeck.synth({ soundtrack: {
    slides: { intro: {"motor":{"instrument":"drone","notes":[45]}}, rest: false }
  } }), slides: [{ id: "intro", el, loop: 200 }, { id: "rest", el }] });`;
  const output = convert(input);
  assert.deepEqual(output.manual, []);
  assert.match(output.source, /slides: \{\}/);
  assert.match(output.source, /soundtrack: \{"motor":/);
  assert.match(output.source, /graph: \{ soundtrack: false \}/);
  const conflict = input.replace('id: "rest", el', 'id: "rest", el, graph: { soundtrack: music }');
  assert.equal(upgradeGraph(conflict).source, conflict);
  assert.match(upgradeGraph(conflict).manual[0].reason, /Duplicate graph.soundtrack/);
});

test("external scores require review without blocking independent slide migrations", () => {
  const result = convert(`CracktroDeck.create({
    sound: CracktroDeck.synth({ soundtrack }),
    slides: [{ id: "intro", el, loop: 200 }]
  });`);
  assert.match(result.source, /synth\(\{ soundtrack \}\)/);
  assert.match(result.source, /graph: 200/);
  assert.deepEqual(result.manual.map(m => m.reason), ["Review external soundtrack.slides for local graph ownership"]);
});

test("upgrade literal defaults and module timing without moving a built-in stepper or unrelated methods", () => {
  const { source } = convert(`const kit = { loopFor: () => 200 };
  CracktroDeck.slide({ id: "x", experience: { soundtrack: false }, build({ stepper }) {
    return { group, el, ...stepper(2, { el, onStep }) };
  } });
  CracktroDeck.create({ loopFor: () => 400, kit });`);
  assert.match(source, /graphFor: \(\) => 400/);
  assert.match(source, /loopFor: \(\) => 200/);
  assert.match(source, /graph: \{ soundtrack: false \}/);
  assert.match(source, /\.\.\.stepper\(2, \{ el, onStep \}\)/);
});

test("ambiguous declarations are reported without partial rewrites", () => {
  for (const fields of [
    "loop: {}", "loop: { bindings: {}, stillMs: 500 }",
    "loop: timing()", "loop: 300, graph: { signals: { x: 1 } }", "loop: { ...shared, cycleMs: 10 }",
    'loop: { bindings: { "--x": "t" }, cues: { x: { duration: 2 } } }',
    "experience: { graph: { version: 3 } }", "loop: 600, ambientInputs() { return this.values; }",
    'experience: { loop: "legacy", soundtrack: false }', 'experience: { graph: {}, loop: 100 }',
    "loop: 600, ...CracktroDeck.scene3D(el, scene, { update })", "loop: 600, ...other",
    "loop: 60, [key]: unknown",
  ]) {
    const source = `CracktroDeck.slide({ id: "unclear", build() {\n  return { el, group, ${fields} };\n} });`;
    const result = upgradeGraph(source);
    assert.equal(result.source, source, fields);
    assert.equal(result.manual[0].line, 2, fields);
  }
});

test("preserve imperative adapters, dynamic hooks and deck-wide score settings for review", () => {
  const source = `CracktroDeck.slide({ id: "x", build() {
    const view = CracktroDeck.scene3D(el, spec, { update });
    const slide = { el, group, tick(t, frame) { view.tick(t, frame); } };
    return CracktroSim.attach(slide, options);
  } });
  CracktroDeck.create({ sound: CracktroDeck.synth({ soundtrack: { slides: { x: false } } }) });`;
  const result = upgradeGraph(source);
  assert.equal(result.source, source);
  assert.ok(result.manual.some(m => m.reason.includes("CracktroSim.attach") && m.line === 4));
  assert.ok(result.manual.some(m => m.reason.includes("scene3D") && m.line === 2));
});

test("CLI defaults to a dry run, emits JSON, writes only authored files, and never runs the deck", t => {
  const dir = `.upgrade-graph-test-${process.pid}`;
  mkdirSync(dir);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "deck"));
  const file = join(dir, "deck", "sample.js");
  const source = `throw new Error("must not run");\r\nCracktroDeck.slide({ id: "sample", loop: 400, build });\r\n`;
  writeFileSync(file, source);
  writeFileSync(join(dir, "runtime.js"), source);
  writeFileSync(join(dir, "deck.js"), "CracktroDeck.create({ loopFor: timing });");
  function run(...args) {
    const result = spawnSync(process.execPath, [join(import.meta.dirname, "upgrade-graph.mjs"), "--json", ...args, dir],
      { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr + result.stdout);
    return JSON.parse(result.stdout);
  }
  const dry = run();
  assert.equal(dry.graphVersion, 2);
  assert.equal(dry.files.length, 2);
  assert.equal(dry.files[0].manual[0].line, 1);
  assert.equal(dry.files[1].changed, true);
  assert.equal(dry.files[1].written, false);
  assert.equal(readFileSync(file, "utf8"), source);
  assert.equal(run("--write").files[1].written, true);
  assert.equal(readFileSync(file, "utf8"), source.replace("loop: 400", "graph: 400"));
  assert.equal(readFileSync(join(dir, "runtime.js"), "utf8"), source);
  assert.equal(run("--write").files[1].changed, false);
});
