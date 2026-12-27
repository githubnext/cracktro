import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../../sim.mjs";
import kit from "../../engine/knobs.js";

let definition;
globalThis.window = { CracktroDeck: { slide(value) { definition = value; } } };
await import("./feature-simulation.js");

function starter(step = 0, withSim = true) {
  let panel;
  const metrics = [], paths = [], nodes = [];
  const element = (tag, attrs = {}, ...children) => {
    const el = {
      tag, attrs, dataset: { step: String(step) }, textContent: children[0],
      append() {}, replaceChildren() {}, addEventListener() {}, removeEventListener() {},
      style: { setProperty() {} },
      setAttribute(key, value) { attrs[key] = value; },
      querySelectorAll() { return paths; },
    };
    if (tag === "strong") metrics.push(el);
    if (tag === "path" && attrs.class?.startsWith("line ")) paths.push(el);
    nodes.push(el);
    return el;
  };
  globalThis.document = { createElement: element, createElementNS: (_, tag) => element(tag) };
  window.CracktroSim = withSim ? {
    pipeline: CracktroSim.pipeline,
    async knobs() { return { ...kit, panel(options) { return panel = kit.panel(options); } }; },
  } : undefined;
  const slide = definition.build({
    h: element, s: element, head: () => element("header"), em: text => text, entryGraph: () => ({}),
    steps: (el, _, { onStep }) => ({
      enter: onStep,
      onNext() { el.dataset.step = String(++step); onStep(); },
    }),
  });
  return { slide, spec: slide.graph?.sim, metrics, paths, nodes, get panel() { return panel; } };
}

async function run(t, step) {
  const deck = starter(step);
  const options = deck.spec.sims.queue;
  const model = new URL(`../../engine/${options.model}`, import.meta.url);
  const sim = CracktroSim.create({ ...options, worker: nodeWorker(model) });
  t.after(async () => { deck.slide.leave(); await sim.close(); });
  deck.slide.enter();
  await sim.ready;
  // Keep the worker paused so each observation has an exact simulation time.
  const commands = [];
  await deck.spec.ready({ queue: {
    ...sim, async start() {},
    call(...args) {
      const command = sim.call(...args);
      commands.push(command);
      return command;
    },
  } });
  let painted;
  sim.onFrame(snapshot => { painted = snapshot; });
  async function at(time) {
    await Promise.all(commands.splice(0));
    await sim.seek({ time });
    const end = Date.now() + 3000;
    while (painted?.position.time !== time) {
      if (Date.now() > end) throw new Error(`missing snapshot at ${time}`);
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    return painted.state;
  }
  return { ...deck, at };
}

test("reading view builds without the simulator", () => {
  const { slide, nodes } = starter(0, false);
  assert.match(slide.reading.blocks[0].text, /human review/);
  const visuals = nodes.filter(node => node.attrs["data-cr-preview"] === "visual");
  assert.equal(visuals.length, 1);
  assert.equal(visuals[0].tag, "svg");
  assert.match(visuals[0].attrs["aria-label"], /preparation.*human review.*merge/);
  assert.deepEqual(nodes.filter(node => node.tag === "text").map(node => node.textContent),
    ["Preparation", "Human review", "Merged"]);
  assert.ok(nodes.some(node => node.tag === "path" && node.attrs.d?.length));
});

test("two and four agents move the backlog without raising sustained merge throughput", async t => {
  for (const [step, workers] of [1, 2, 4].entries()) {
    const { at } = await run(t, step);
    const initial = await at(48 * 3);
    const later = await at(96 * 3);
    const [prep, review] = later.stages;
    assert.equal(prep.workers, workers);
    assert.equal(later.arrived, 288);
    assert.equal(later.completed - initial.completed, workers === 1 ? 60 : 120);
    assert.equal(prep.queued > 0, workers < 4);
    assert.equal(review.queued > 0, workers === 4);
    assert.equal(prep.queued + prep.busy + review.queued + review.busy + later.completed, later.arrived);
  }
});

test("steps and standalone controls change the running pipeline", async t => {
  const { slide, panel, at, metrics, paths } = await run(t, 0);
  const [team, arrivals, prep, burst] = panel.controls;
  slide.onNext();
  assert.equal(team.value, 2);
  assert.equal((await at(1)).stages[0].workers, 2);
  team.set(4);
  arrivals.set(6);
  prep.set(2.5);
  burst.press();
  const state = await at(2.2);
  assert.equal(state.arrived, 13);
  assert.equal(state.stages[0].workers, 4);
  assert.equal(state.stages[0].completed, 3); // Original job retains its longer service time.
  assert.equal(state.stages[1].queued, 2);
  assert.deepEqual(metrics.slice(0, 3).map(m => m.textContent), ["6", "2", "0"]);
  assert.equal(paths.length, 2);
  for (const path of paths) assert.match(path.attrs.d, /^M[^L]+$/);
  await at(3);
  for (const path of paths) assert.match(path.attrs.d, /^M[^L]+L/);
  slide.leave();
  assert.equal(panel.controls.length, 0);
});
