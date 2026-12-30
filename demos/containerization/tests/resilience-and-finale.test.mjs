import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../../../skills/cracktro/sim.mjs";
import CracktroViz from "../../../skills/cracktro/engine/viz.js";

const root = new URL("../", import.meta.url);
const model = new URL("../sim/network.js", import.meta.url);

function create(config = {}, seed = 41) {
  return CracktroSim.create({ name: "resilience-finale", worker: nodeWorker(model), seed, config });
}

test("paired network workers conserve stock, respect capacities, and reproduce the closure outcome", async () => {
  const sims = [create(), create({ redundancy: true }), create()];
  try {
    await Promise.all(sims.map(sim => sim.ready));
    const at20 = [];
    for (let tick = 1; tick <= 30; tick++) {
      const snapshots = sims.map(sim => stateAt(sim, tick));
      await Promise.all(sims.map(sim => sim.step(1)));
      const states = await Promise.all(snapshots);
      for (const state of states) {
        assert.equal(state.tick, tick);
        assert.equal(state.generated, state.delivered + state.backlog);
        assert.equal(state.backlog, state.ports.reduce((sum, port) => sum + port.backlog, 0));
        assert.equal(state.generated, state.demand.reduce((sum, od) => sum + od.generated, 0));
        for (const port of state.ports) {
          assert.ok(port.handled <= port.capacity, `${port.id} exceeded port capacity at tick ${tick}`);
          if (port.closed) assert.equal(port.handled, 0);
        }
        for (const route of state.routes) {
          assert.ok(route.moved <= route.capacity, `${route.from}-${route.to} exceeded capacity at tick ${tick}`);
          if (state.ports.find(port => port.id === "H").closed &&
              (route.from === "H" || route.to === "H")) assert.equal(route.moved, 0);
        }
      }
      assert.deepEqual(states[0].demand, states[1].demand, "backup route keeps the same seeded demand");
      assert.deepEqual(states[0].demand, states[2].demand, "replay keeps the same seeded demand");
      assert.deepEqual(states[0], states[2], "identical configuration and seed reproduce exact snapshots");
      if (tick === 8 || tick === 21) {
        assert.ok(states.every(state => !state.ports.find(port => port.id === "H").closed));
      }
      if (tick === 9 || tick === 20) {
        assert.ok(states.every(state => state.ports.find(port => port.id === "H").closed));
      }
      if (tick === 20) at20.push(structuredClone(states[0]), structuredClone(states[1]));
      if (tick === 30) assert.ok(states.every(state => !state.ports.find(port => port.id === "H").closed));
    }
    const [hubOnly, backup] = at20;
    assert.ok(backup.delivered > hubOnly.delivered);
    assert.ok(backup.backlog < hubOnly.backlog);
    assert.ok(backup.alternateTransfers > 0);
    assert.equal(hubOnly.alternateTransfers, 0);
    assert.equal(backup.ports.length, 6);
    assert.deepEqual(backup.ports.map(port => port.id), ["A", "B", "H", "R", "X", "Y"]);
  } finally {
    await Promise.all(sims.map(sim => sim.close()));
  }
});

test("the slide locks a prediction, compares accepted values, and exposes exact accessible outcomes", async () => {
  const source = await readFile(new URL("deck/resilience-and-finale.js", root), "utf8");
  const guide = await readFile(new URL("slides/resilience-and-finale.md", root), "utf8");
  assert.match(source, /Predict: which configuration leaves less total backlog at tick 20/);
  assert.match(source, /lockedPrediction = predictionChoice/);
  assert.match(source, /Replay same comparison/);
  assert.match(source, /lockedPrediction = null/);
  assert.match(source, /worker\.seek\(\{ step: horizon \}\)/);
  assert.match(source, /worker\.seek\(\{ step: recoveryTick \}\)/);
  assert.match(source, /acceptedState\(worker, name, tick\)/);
  assert.match(source, /state\?\.tick !== tick \|\| snapshot\?\.position\?\.step !== tick/);
  assert.match(source, /renderOutcomes\(h, totalsBody, nodeBody, outcomes\)/);
  assert.match(source, /aria-label": "Accepted synthetic network outcomes at ticks 20 and 30"/);
  assert.match(source, /aria-label": "Accepted backlog by fictional network node at tick 20"/);
  assert.match(source, /h\("td", \{\}, String\(outcome\.at20\.backlog\)\)/);
  assert.match(source, /h\("td", \{\}, String\(outcomes\.hubOnly\.at20\.nodeBacklog\[id\]\)\)/);
  assert.match(source, /seed = 41/);
  assert.match(guide, /Replay keeps the prediction; Reset clears it/);
});

test("the finale bounds published claims and links the synthetic model", async () => {
  const source = await readFile(new URL("deck/resilience-and-finale.js", root), "utf8");
  const guide = await readFile(new URL("slides/resilience-and-finale.md", root), "utf8");
  const dossier = await readFile(new URL("stories/resilience-and-finale.json", root), "utf8");
  assert.match(source, /doi\.org\/10\.1016\/j\.jinteco\.2015\.09\.001/);
  assert.match(source, /iso\.org\/standard\/76912\.html/);
  assert.match(source, /no exact coefficient, result-table locator or outcome-unit specification was verified/);
  assert.match(source, /No historical trade snapshot is used/);
  assert.match(source, /synthetic, same-seed outputs/);
  assert.match(source, /href: "\.\/sim\/network\.md"/);
  assert.match(guide, /pp\. 36–50/);
  assert.match(guide, /1962–1990/);
  assert.match(guide, /no historical snapshot is used/);
  assert.match(guide, /ref: bernhofen-2016/);
  assert.match(guide, /ref: iso-668-2020/);
  assert.match(dossier, /"accepted-paired-outcomes"/);
  assert.match(dossier, /not a real-port model or a calibrated forecast/);
  assert.match(dossier, /Exact coefficient, result-table locator, outcome-unit specification and independent reproduction are unavailable/);
});

test("the zoom uses native keyed scene transitions and the slide is registered once", async () => {
  const source = await readFile(new URL("deck/resilience-and-finale.js", root), "utf8");
  const html = await readFile(new URL("index.html", root), "utf8");
  const guide = await readFile(new URL("slides/resilience-and-finale.md", root), "utf8");
  assert.match(source, /CracktroViz\.stageTransition\(container, terminal/);
  assert.match(source, /CracktroViz\.stageTransition\(terminal, network/);
  assert.match(source, /CracktroViz\.story\(\{/);
  assert.match(source, /container-unit/);
  assert.match(source, /role: "img"/);
  assert.match(guide, /settles at the selected step under reduced motion/);
  assert.doesNotMatch(source, /<svg|CracktroDeck\.s\(|@keyframes|setTimeout\(|requestAnimationFrame\(/);
  assert.equal((html.match(/src="\.\.\/\.\.\/demo\/viz\.js"/g) ?? []).length, 1);
  assert.equal((html.match(/src="\.\/deck\/resilience-and-finale\.js"/g) ?? []).length, 1);
  assert.equal((html.match(/src="\.\/deck\/(?:before-the-box|shared-interface|paired-experiment|terminal-operations|adoption-and-network|trade-evidence|uneven-geography)\.js"/g) ?? []).length, 7);
});

test("native transition scenes validate and preserve one unit through the network view", async () => {
  const priorWindow = globalThis.window;
  const hadWindow = Object.hasOwn(globalThis, "window");
  let slide;
  const elements = [];
  globalThis.window = {
    CracktroDeck: {
      slide(definition) { slide = definition; },
      stepper(count, options = {}) {
        let i = 0;
        return {
          steps: () => [i, count],
          enter(dir = 1) { i = dir < 0 ? count : 0; options.onStep?.(i); },
          onStep: options.onStep,
        };
      },
    },
  };
  let workers = [];
  try {
    await import("../deck/resilience-and-finale.js");
    const fakeElement = (tag, attrs = {}, ...children) => ({
      tag, attrs, children, listeners: new Map(), _text: "",
      get value() { return attrs.value; },
      get textContent() { return this._text || children.map(child => typeof child === "string" ? child : child.textContent ?? "").join(""); },
      set textContent(value) {
        this._text = String(value);
        if (this._text === "") children.length = 0;
        else children.length = 0;
      },
      append(...items) { children.push(...items); this._text = ""; },
      addEventListener(type, listener) { this.listeners.set(type, listener); },
    });
    const h = (tag, attrs = {}, ...children) => {
      const element = fakeElement(tag, attrs, ...children);
      elements.push(element);
      return element;
    };
    const built = slide.build({ h });
    const guide = await readFile(new URL("slides/resilience-and-finale.md", root), "utf8");
    const heading = guide.match(/^### (.+) \{#resilience-and-finale\}$/m);
    assert.ok(heading, "slide metadata contains the finale heading");
    assert.equal(elements.find(element => element.tag === "h1")?.textContent, heading[1]);
    const scenes = built.graph.viz.scenes;
    assert.equal(scenes.length, 5);
    scenes.forEach(scene => CracktroViz.validate(scene));
    for (const index of [0, 2, 4]) {
      const unit = scenes[index].marks.find(mark => mark.id === "container-unit");
      assert.ok(unit, `persistent container identity at scene ${index}`);
      assert.equal(unit.fill, "#db8b32");
    }
    assert.ok(scenes[0].marks.find(mark => mark.id === "container-unit").width >
      scenes[4].marks.find(mark => mark.id === "container-unit").width);
    assert.deepEqual(
      scenes[4].marks.filter(mark => mark.id.startsWith("route-")).map(mark => mark.id).sort(),
      ["route-A-H", "route-A-R", "route-B-H", "route-B-R", "route-H-X", "route-H-Y", "route-R-X", "route-R-Y"],
    );
    assert.equal(slide.id, "resilience-and-finale");

    workers = [create(), create({ redundancy: true })];
    await Promise.all(workers.map(worker => worker.ready));
    const snapshots = await Promise.all(workers.map(async worker => {
      const states = {};
      for (let tick = 1; tick <= 30; tick++) {
        const accepted = stateAt(worker, tick);
        await worker.step(1);
        states[tick] = await accepted;
      }
      return states;
    }));
    const handles = Object.fromEntries(["hubOnly", "backup"].map((key, index) => {
      let latest = null;
      return [key, {
        status: "READY",
        latest: () => latest,
        async reset() { latest = { state: { tick: 0 }, position: { step: 0 } }; },
        async seek({ step }) { latest = { state: snapshots[index][step], position: { step } }; },
      }];
    }));
    built.graph.sim.ready(handles);
    const radios = elements.filter(element => element.attrs.type === "radio");
    const run = elements.find(element => element.attrs.type === "button" &&
      element.textContent === "Compare configurations");
    const reset = elements.find(element => element.attrs.type === "button" && element.textContent === "Reset");
    const totals = elements.find(element => element.attrs["aria-label"] ===
      "Accepted synthetic network outcomes at ticks 20 and 30");
    const nodeTable = elements.find(element => element.attrs["aria-label"] ===
      "Accepted backlog by fictional network node at tick 20");
    const result = elements.find(element => element.attrs["aria-live"] === "polite" &&
      element.textContent.includes("Choose a prediction before running"));
    const status = elements.find(element => element.attrs.role === "status");
    const rows = table => table.children.at(-1).children;
    const cells = row => row.children.map(cell => cell.textContent);

    const backupPrediction = radios.find(radio => radio.attrs.value === "backup");
    backupPrediction.checked = true;
    backupPrediction.listeners.get("change")();
    assert.equal(run.disabled, false, `ready workers: ${workers.map(worker => worker.status).join(", ")}`);
    await run.listeners.get("click")();
    const firstTotals = rows(totals).map(cells);
    const nodeRows = rows(nodeTable).map(cells);
    assert.equal(firstTotals.length, 2, status.textContent);
    assert.equal(nodeRows.length, 6);
    assert.ok(firstTotals.every(row => row.slice(1).every(value => Number.isInteger(Number(value)))));
    assert.ok(nodeRows.every(row => row.slice(1).every(value => Number.isInteger(Number(value)))));
    assert.equal(Number(firstTotals[0][2]), nodeRows.reduce((sum, row) => sum + Number(row[1]), 0));
    assert.equal(Number(firstTotals[1][2]), nodeRows.reduce((sum, row) => sum + Number(row[2]), 0));
    assert.ok(Number(firstTotals[1][2]) < Number(firstTotals[0][2]));
    assert.match(result.textContent, /Prediction matched/);
    assert.equal(run.textContent, "Replay same comparison");
    await run.listeners.get("click")();
    assert.deepEqual(rows(totals).map(cells), firstTotals);
    await reset.listeners.get("click")();
    assert.equal(rows(totals).length, 0);
    assert.equal(rows(nodeTable).length, 0);
    assert.ok(radios.every(radio => !radio.checked));
    assert.equal(run.textContent, "Compare configurations");
    assert.equal(run.listeners.has("keydown"), false, "buttons must not swallow deck navigation keys");

    assert.deepEqual(built.steps(), [0, 6]);
    built.onStep(5);
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    assert.match(result.textContent, /Prediction did not match/);
    built.onStep(6);
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    assert.match(result.textContent, /Prediction matched/);
  } finally {
    await Promise.all(workers.map(worker => worker.close()));
    if (hadWindow) globalThis.window = priorWindow;
    else delete globalThis.window;
  }
});
