import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../../../skills/cracktro/sim.mjs";

let definition;
const previousWindow = globalThis.window;
globalThis.CracktroDeck = {
  stepper(count, options = {}) {
    let i = 0;
    return {
      steps: () => [i, count],
      enter(dir = 1) { i = dir < 0 ? count : 0; options.onStep?.(i); },
      onStep: options.onStep,
    };
  },
};
globalThis.window = { CracktroDeck: { ...globalThis.CracktroDeck, slide: slide => { definition = slide; } } };
const { seeds, horizon, experimentSpecs, runExperiment, summarizeOutcomes } = await import("../deck/paired-experiment.js");
if (previousWindow === undefined) delete globalThis.window;
else globalThis.window = previousWindow;

class Element {
  constructor(tag, attributes, children) {
    this.tag = tag;
    this.attributes = attributes;
    this.children = children;
    this.disabled = Boolean(attributes.disabled);
    this.value = attributes.value;
    this.textContent = children.filter(child => typeof child === "string").join("");
    this.listeners = {};
  }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
}
const h = (tag, attributes, ...children) => new Element(tag, attributes, children.flat(Infinity));
const descendants = node => [node, ...node.children.filter(child => child instanceof Element).flatMap(descendants)];

test("eight actual paired workers use identical seed traces and resources and produce a repeatable bootstrap", async () => {
  const model = new URL("../sim/terminal.js", import.meta.url);
  const specs = experimentSpecs(model.href);
  const handles = Object.fromEntries(Object.entries(specs).map(([name, spec]) => [name,
    CracktroSim.create({ name, worker: nodeWorker(model), seed: spec.seed, config: spec.config }),
  ]));
  const resources = { cranes: 4, berths: 3, yardCapacity: 40 };
  try {
    await Promise.all(Object.values(handles).map(worker => worker.ready));
    const result = await runExperiment(handles, resources);
    assert.equal(result.runs.length, 8);
    assert.equal(new Set(seeds).size, 8);
    for (const pair of result.runs) {
      assert.equal(specs[`breakbulk-${pair.seed}`].seed, specs[`container-${pair.seed}`].seed);
      const { mode: breakbulkMode, ...breakbulkConfig } = specs[`breakbulk-${pair.seed}`].config;
      const { mode: containerMode, ...containerConfig } = specs[`container-${pair.seed}`].config;
      assert.equal(breakbulkMode, "breakbulk");
      assert.equal(containerMode, "container");
      assert.deepEqual(breakbulkConfig, containerConfig);
      assert.deepEqual(pair.breakbulk.arrivals, pair.container.arrivals);
      assert.deepEqual(pair.breakbulk.gateArrivals, pair.container.gateArrivals);
      for (const state of [pair.breakbulk, pair.container]) {
        assert.equal(state.time, horizon);
        assert.equal(state.requestedCranes, resources.cranes);
        assert.equal(state.requestedBerths, resources.berths);
        assert.equal(state.requestedYardCapacity, resources.yardCapacity);
      }
    }
    assert.equal(result.summary.n, 8);
    assert.deepEqual(result.summary.differences, result.runs.map(pair => pair.breakbulk.handlingMoves - pair.container.handlingMoves));
    assert.ok(Number.isFinite(result.summary.meanImprovement));
    assert.equal(result.summary.interval.confidence, 0.95);
    assert.ok(Number.isFinite(result.summary.interval.lower));
    assert.ok(result.summary.interval.lower <= result.summary.interval.upper);
    for (const mode of ["breakbulk", "container"]) {
      const states = result.runs.map(pair => pair[mode]);
      const completed = states.filter(state => state.completedVessels > 0);
      assert.equal(result.outcomes[mode].laborHours, states.reduce((sum, state) => sum + state.laborHours, 0) / 8);
      assert.equal(result.outcomes[mode].departed, states.reduce((sum, state) => sum + state.departed, 0) / 8);
      assert.equal(result.outcomes[mode].turnaroundRuns, completed.length);
      assert.equal(result.outcomes[mode].meanTurnaround, completed.length ?
        completed.reduce((sum, state) => sum + state.meanTurnaround, 0) / completed.length : null);
    }
    const replay = await runExperiment(handles, resources);
    assert.deepEqual(replay, result);
  } finally {
    await Promise.all(Object.values(handles).map(worker => worker.close()));
  }
});

test("turnaround excludes runs without completed vessels rather than averaging model placeholder zero", () => {
  const state = (completedVessels, meanTurnaround) => ({ completedVessels, meanTurnaround, laborHours: 5, departed: 2 });
  const result = summarizeOutcomes([
    { breakbulk: state(0, 0), container: state(0, 0) },
    { breakbulk: state(2, 8), container: state(0, 0) },
  ]);
  assert.equal(result.breakbulk.meanTurnaround, 8);
  assert.equal(result.breakbulk.turnaroundRuns, 1);
  assert.equal(result.container.meanTurnaround, null);
  assert.equal(result.container.turnaroundRuns, 0);
});

test("the slide links its model specification and separately bounds Goldberg as qualitative context", () => {
  const slide = definition.build({ h });
  const nodes = descendants(slide.el);
  const links = nodes.filter(node => node.tag === "a");
  assert.ok(links.some(link => link.getAttribute("href") === "./sim/README.md" &&
    link.textContent === "Terminal model specification and limitations"));

  const goldberg = links.find(link => link.getAttribute("href") ===
    "https://researchrepository.ilo.org/esploro/outputs/journalArticle/Longshoremen-and-the-modernisation-of-cargo/995274990002676");
  assert.ok(goldberg, "Goldberg source should be clickable");
  assert.equal(goldberg.textContent, "Goldberg (1973), pp. 253–279");
  const boundary = nodes.find(node => node.tag === "p" && node.children.includes(goldberg));
  assert.ok(boundary, "the qualitative source link should remain inside its bounded source note");
  assert.match(boundary.textContent, /qualitative labor-history context, not a model parameter or calibration/i);
  assert.match(boundary.textContent, /page-level claim review is pending/i);
});

test("readiness, failure, replay and reset keep selected resources and prevent stale results", async () => {
  const slide = definition.build({ h });
  const nodes = descendants(slide.el);
  const button = label => nodes.find(node => node.tag === "button" && node.textContent === label);
  const run = button("Run 8 pairs"), replay = button("Replay"), reset = button("Reset");
  const status = nodes.find(node => node.getAttribute("role") === "status");
  const crane = nodes.find(node => node.getAttribute("aria-label") === "Cranes for both modes");
  let fail = false;
  const seen = [];
  const workers = Object.fromEntries(Object.keys(slide.graph.sim.sims).map(name => [name, {
    status: "READY",
    reset: async () => {},
    input: async values => { seen.push(values.cranes); },
    seek: async () => { if (fail) throw new Error("seek failed"); },
    latest: () => ({ position: { time: horizon }, state: {
      handlingMoves: name.startsWith("breakbulk") ? 10 : 4,
      laborHours: 8, departed: 2, meanTurnaround: 3, completedVessels: 1,
    } }),
  }]));
  assert.equal(run.disabled, true);
  assert.equal(reset.disabled, true);
  slide.graph.sim.ready({ ...workers, "container-41": { status: "FAILED" } });
  assert.equal(reset.disabled, true);
  assert.match(status.textContent, /Reload/);
  slide.graph.sim.ready(workers);
  assert.equal(run.disabled, false);
  crane.value = "5";
  await run.listeners.click();
  assert.equal(replay.disabled, false);
  assert.ok(nodes.some(node => node.textContent.includes("modeled crew-hours 8.0")));
  assert.ok(nodes.some(node => node.textContent.includes("vessel turnaround 3.0 h (8/8 runs)")));
  assert.ok(nodes.some(node => node.textContent.includes("cargo units departed 2.0")));
  assert.deepEqual(seen, Array(16).fill(5));
  fail = true;
  await replay.listeners.click();
  assert.equal(replay.disabled, true);
  assert.equal(reset.disabled, false);
  assert.match(status.textContent, /failed/);
  fail = false;
  workers["container-42"].latest = () => ({ position: { time: 0 }, state: { handlingMoves: 4 } });
  await run.listeners.click();
  assert.equal(replay.disabled, true);
  assert.match(status.textContent, /Missing completed container snapshot/);
  await reset.listeners.click();
  assert.equal(crane.value, "5");
  assert.equal(replay.disabled, true);
  assert.match(status.textContent, /Reset complete/);
  slide.leave();
  assert.equal(run.disabled, true);
  assert.equal(reset.disabled, true);
});

test("right-arrow scenario stepper walks through baseline, bottleneck, and expanded resource scenarios", async () => {
  const slide = definition.build({ h });
  assert.deepEqual(slide.steps(), [0, 3]);
  const nodes = descendants(slide.el);
  const crane = nodes.find(node => node.getAttribute("aria-label") === "Cranes for both modes");
  const status = nodes.find(node => node.getAttribute("role") === "status");
  const seenCranes = [];
  const workers = Object.fromEntries(Object.keys(slide.graph.sim.sims).map(name => [name, {
    status: "READY",
    reset: async () => {},
    input: async values => { seenCranes.push(values.cranes); },
    seek: async () => {},
    latest: () => ({ position: { time: horizon }, state: {
      handlingMoves: name.startsWith("breakbulk") ? 12 : 5,
      laborHours: 7, departed: 3, meanTurnaround: 2.5, completedVessels: 1,
    } }),
  }]));
  slide.onStep(2);
  slide.graph.sim.ready(workers);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(crane.value, "1");
  assert.ok(seenCranes.includes(1));
  assert.match(status.textContent, /Eight synthetic pairs complete/);
  slide.onStep(3);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(crane.value, "6");
  assert.ok(seenCranes.includes(6));
});
