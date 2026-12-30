import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import "../../../skills/cracktro/engine/measurements.js";

let definition;
let compilation;
let stepperCount;
globalThis.window = {
  CracktroDeck: {
    slide: slide => { definition = slide; },
    stepper(count, { onStep } = {}) {
      stepperCount = count;
      let step = 0;
      onStep?.(step, count, { direction: 1 });
      const reset = (direction = 1) => {
        step = direction < 0 ? count : 0;
        onStep?.(step, count, { direction });
      };
      return {
        current: () => step,
        steps: () => [step, count],
        reset,
        enter: reset,
        still() { step = count; onStep?.(step, count, { direction: 1, instant: true }); },
        onNext() {
          if (step >= count) return false;
          step++;
          onStep?.(step, count, { direction: 1 });
          return true;
        },
        onPrev() {
          if (step <= 0) return false;
          step--;
          onStep?.(step, count, { direction: -1 });
          return true;
        },
      };
    },
  },
};
globalThis.CracktroDeck = globalThis.window.CracktroDeck;
let routedTerminalSnapshots = 0;
globalThis.CracktroVoxels = {
  compile(world, options) {
    const wrapped = {
      ...options,
      update(scene, frame, snap) {
        if (snap) routedTerminalSnapshots++;
        options.update?.(scene, frame, snap);
      },
    };
    compilation = { world, options: wrapped };
    return { scene: world.scene, options: wrapped };
  },
};
await import("../deck/terminal-operations.js");

class Element {
  constructor(tag, attributes = {}, children = []) {
    this.tag = tag;
    this.attributes = { ...attributes };
    this.children = children.flat(Infinity);
    this.listeners = new Map();
    this.disabled = Boolean(attributes.disabled);
    this.value = attributes.value === undefined ? "" : String(attributes.value);
    this.checked = Boolean(attributes.checked);
    this.hidden = Boolean(attributes.hidden);
    this._text = undefined;
  }
  get textContent() {
    return this._text ?? this.children.map(child =>
      child instanceof Element ? child.textContent : String(child)).join("");
  }
  set textContent(value) {
    this._text = String(value);
    this.children = [];
  }
  addEventListener(type, listener) { this.listeners.set(type, listener); }
  async fire(type) { return this.listeners.get(type)?.({ target: this }); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  append(...children) { this.children.push(...children.flat(Infinity)); }
}

const h = (tag, attributes, ...children) => new Element(tag, attributes, children);
const descendants = node => [node, ...node.children.filter(child => child instanceof Element).flatMap(descendants)];
const find = (nodes, predicate) => {
  const found = nodes.find(predicate);
  assert.ok(found, "expected slide control was not found");
  return found;
};
const tick = () => new Promise(resolve => setImmediate(resolve));
async function until(predicate) {
  for (let i = 0; i < 50; i++) {
    if (predicate()) return;
    await tick();
  }
  assert.fail("condition did not settle");
}

function stateAt(time, patch = {}) {
  return {
    time, mode: "container", arrivals: [], gateArrivals: [],
    arrived: 6, onVessels: 1, handled: 3, yard: 3, departed: 2,
    yardReserved: 3, yardCapacity: 30, busyCranes: 1, cranes: 2,
    occupiedBerths: 1, berths: 2, queuedVessels: 1,
    laborHours: 4, handlingMoves: 7, meanTurnaround: 0,
    completedVessels: 0, bottleneck: "crane", truckDeparted: 1,
    railDeparted: 0, peakYardReserved: 4, vesselQueueHours: 1,
    cranePressureHours: 2, yardPressureHours: 0, departureQueueHours: 1,
    horizon: 72, gateWaiting: 1, gateBusy: 0, unloadingCranes: 1,
    loadingCranes: 0, vesselDeparted: 1, importArrived: 3,
    exportArrived: 2, transshipmentArrived: 1, importOnVessels: 1,
    transshipmentOnVessels: 0, importYard: 1, exportYard: 1,
    transshipmentYard: 1, importDeparted: 1, exportDeparted: 1,
    transshipmentDeparted: 0, gateQueueHours: 1, transshipmentSecondLifts: 0,
    requestedCranes: 2, requestedBerths: 2, requestedYardCapacity: 30,
    railShare: .3, craneOutage: false, burstArrivals: [],
    outboundCapacity: 12, yardPriority: "ARRIVAL_ORDER", vesselBurstArrivals: [],
    ...patch,
  };
}

function fakeTerminal() {
  const defaults = {
    cranes: 2, berths: 2, yardCapacity: 30, railShare: .3,
    craneOutage: false, outboundCapacity: 12, yardPriority: "ARRIVAL_ORDER",
  };
  const listeners = new Set();
  const calls = [];
  const q = {
    status: "READY",
    runId: "test-run",
    snapshot: {
      runId: "test-run", position: { time: 0, step: 0 },
      state: stateAt(0), inputs: { ...defaults },
    },
    failSeekAt: null,
    suppressInputSnapshot: false,
    calls,
    latest() { return this.snapshot; },
    onFrame(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    emit(time, patch = {}, inputPatch = {}) {
      this.snapshot = {
        runId: this.runId,
        position: { time, step: Math.round(time * 10) },
        state: stateAt(time, patch),
        inputs: { ...this.snapshot.inputs, ...inputPatch },
      };
      for (const listener of [...listeners]) listener(this.snapshot);
    },
    async seek({ time }) {
      calls.push({ type: "seek", time });
      if (this.failSeekAt === time) throw new Error("seek failed");
      this.emit(time);
    },
    async input(values) {
      calls.push({ type: "input", values });
      if (!this.suppressInputSnapshot) {
        const inputs = { ...this.snapshot.inputs, ...values };
        this.emit(this.snapshot.position.time, {}, inputs);
      }
      return { applied: values };
    },
    async reset() {
      calls.push({ type: "reset" });
      this.emit(0, stateAt(0), defaults);
    },
  };
  return q;
}

test("reset after the outcome restores the baseline narrative and camera step", async () => {
  const slide = definition.build({ h });
  const nodes = descendants(slide.el);
  const status = find(nodes, node => node.getAttribute("role") === "status");
  const beat = find(nodes, node => node.getAttribute("class") === "terminal-beat");
  const run = find(nodes, node => node.tag === "button" && node.textContent === "Run to 72 h");
  const reset = find(nodes, node => node.tag === "button" && node.textContent === "Reset to baseline");
  const q = fakeTerminal();
  slide.enter(1);
  slide.graph.sim.ready({ terminal: q });
  await until(() => status.textContent.includes("Baseline accepted"));
  slide.onNext();
  slide.onNext();
  await until(() => status.textContent.includes("Run complete"));
  assert.deepEqual(slide.steps(), [2, 4]);
  assert.match(beat.textContent, /^Step 3 · Baseline 72 h/);
  assert.ok(nodes.some(node => node.textContent.includes("accepted time 72 h")));

  slide.onNext();
  await until(() => status.textContent.includes("Run complete (Crane outage + surge)"));
  assert.deepEqual(slide.steps(), [3, 4]);
  assert.ok(q.calls.some(call => call.type === "input" && call.values.craneOutage === true && call.values.vesselBurst === 2));

  slide.onNext();
  await until(() => status.textContent.includes("Run complete (4 cranes + 50% rail relief)"));
  assert.deepEqual(slide.steps(), [4, 4]);
  assert.ok(q.calls.some(call => call.type === "input" && call.values.cranes === 4 && call.values.yardPriority === "TRANSSHIPMENT_FIRST"));

  await reset.fire("click");
  await until(() => status.textContent.includes("Reset complete"));
  assert.equal(q.snapshot.state.time, 24);
  assert.ok(nodes.some(node => node.textContent.includes("accepted time 24 h")));
  assert.deepEqual(slide.steps(), [0, 4]);
  assert.match(beat.textContent, /^Step 1 · Snapshot/);
  assert.equal(run.disabled, false);
  assert.equal(slide.onNext(), true);
  assert.deepEqual(slide.steps(), [1, 4]);
  assert.match(beat.textContent, /^Step 2 · Intervention/);
  slide.leave();
});

test("terminal slide controls use accepted snapshots, accessible readouts and visit-safe replay", async () => {
  const slide = definition.build({ h });
  const nodes = descendants(slide.el);
  const title = find(nodes, node => node.tag === "h1");
  assert.equal(title.textContent, "Where does cargo wait next?");
  const markdown = await readFile(new URL("../slides/terminal-operations.md", import.meta.url), "utf8");
  assert.ok(markdown.startsWith(`### ${title.textContent} {#terminal-operations}`));
  const steps = markdown.split("#### Steps")[1].split("####")[0].match(/^- /gm);
  assert.equal(steps.length, stepperCount, "guide lists advances, not the initial beat");
  const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const measurementScript = index.match(/<script type="module" src="([^"]*measurements\.js)"><\/script>/);
  assert.ok(measurementScript, "scaffold loads the shared measurements engine");
  assert.ok(index.indexOf(measurementScript[0]) < index.indexOf('src="./deck/terminal-operations.js"'));
  assert.equal(compilation.world.volumes[0].editable, true);
  assert.equal(compilation.options.snapshot(), undefined);
  for (const field of ["Imports", "Exports", "Transshipment", "Yard", "Queues", "Resources", "Model bottleneck"]) {
    assert.ok(nodes.some(node => node.textContent.includes(field)), `missing accessible ${field} readout`);
  }

  const status = find(nodes, node => node.getAttribute("role") === "status");
  const q = fakeTerminal();
  slide.enter(1);
  slide.graph.sim.ready({ terminal: q });
  await until(() => status.textContent.includes("Baseline accepted at 24 h"));
  const baselineProjection = compilation.options.snapshot();
  assert.equal(baselineProjection.revision, 2);

  const predict = find(nodes, node => node.getAttribute("aria-label") === "Predict the largest accumulated queue at 72 h");
  const comparison = find(nodes, node => node.getAttribute("class") === "terminal-comparison");
  const pick = async value => { predict.value = value; await predict.fire("change"); };
  assert.equal(predict.disabled, false);
  await pick("gate");
  assert.match(comparison.textContent, /Prediction captured: Export trucks at the gate/);
  assert.doesNotMatch(comparison.textContent, /Match|model outcome/);

  q.suppressInputSnapshot = true;
  const cranes = find(nodes, node => node.getAttribute("aria-label") === "Vessel cranes");
  cranes.value = "4";
  await cranes.fire("input");
  await until(() => status.textContent.includes("Vessel cranes setting applied"));
  assert.equal(compilation.options.snapshot(), baselineProjection);
  assert.ok(q.calls.some(call => call.type === "input" && call.values.cranes === 4));
  q.suppressInputSnapshot = false;
  q.emit(24, {
    yard: 4, yardReserved: 4, importYard: 2, exportYard: 1, transshipmentYard: 1,
  });
  const acceptedProjection = compilation.options.snapshot();
  assert.notEqual(acceptedProjection.revision, baselineProjection.revision);

  const priority = find(nodes, node => node.getAttribute("aria-label") === "Outbound yard-pick priority");
  priority.value = "TRANSSHIPMENT_FIRST";
  await priority.fire("change");
  await until(() => q.calls.some(call => call.type === "input" && call.values.yardPriority === "TRANSSHIPMENT_FIRST"));
  const outage = find(nodes, node => node.getAttribute("aria-label") === "Crane outage");
  outage.checked = true;
  await outage.fire("change");
  await until(() => q.calls.some(call => call.type === "input" && call.values.craneOutage === true));
  const gateCount = find(nodes, node => node.getAttribute("aria-label") === "Export-truck burst (1–10 trucks)");
  gateCount.value = "7";
  await gateCount.fire("input");
  await find(nodes, node => node.tag === "button" && node.textContent === "Add export trucks").fire("click");
  await until(() => q.calls.some(call => call.type === "input" && call.values.gateBurst === 7));
  const vessels = find(nodes, node => node.getAttribute("aria-label") === "Inbound vessel burst (1–3 vessels)");
  vessels.value = "3";
  await find(nodes, node => node.tag === "button" && node.textContent === "Schedule vessels").fire("click");
  await until(() => q.calls.some(call => call.type === "input" && call.values.vesselBurst === 3));

  await find(nodes, node => node.tag === "button" && node.textContent === "Run to 72 h").fire("click");
  await until(() => status.textContent.includes("Run complete"));
  assert.ok(q.calls.some(call => call.type === "seek" && call.time === 72));
  assert.match(comparison.textContent, /^No match\. You predicted: Export trucks at the gate \(1 queue-hours\).*Berthed work waiting for a crane led with 2 queue-hours/);
  assert.equal(predict.disabled, true);
  await pick("crane");
  assert.match(comparison.textContent, /You predicted: Export trucks at the gate/);
  const replay = find(nodes, node => node.tag === "button" && node.textContent === "Replay run");
  assert.equal(replay.disabled, false);
  await replay.fire("click");
  await until(() => status.textContent.includes("Replay complete"));
  assert.match(comparison.textContent, /^No match\. You predicted: Export trucks at the gate/);
  assert.deepEqual(q.calls.filter(call => call.type === "seek").slice(-2).map(call => call.time), [0, 72]);

  q.emit(24);
  assert.equal(predict.disabled, true, "a seen outcome cannot be re-predicted by rewinding");
  assert.match(comparison.textContent, /Prediction locked/);
  q.failSeekAt = 72;
  await find(nodes, node => node.tag === "button" && node.textContent === "Run to 72 h").fire("click");
  await until(() => status.textContent.includes("Simulation failed"));
  assert.equal(compilation.options.snapshot(), undefined);
  assert.match(comparison.textContent, /No outcome to compare/);
  assert.ok(nodes.every(node => !node.textContent.includes("accepted time 72 h")));
  q.failSeekAt = null;
  await find(nodes, node => node.tag === "button" && node.textContent === "Reset to baseline").fire("click");
  await until(() => status.textContent.includes("Reset complete"));
  assert.equal(cranes.value, "2");
  assert.equal(predict.value, "");
  assert.equal(predict.disabled, false);
  assert.match(comparison.textContent, /Before running, predict/);
  await pick("crane");
  await find(nodes, node => node.tag === "button" && node.textContent === "Run to 72 h").fire("click");
  await until(() => comparison.textContent.startsWith("Match."));
  await find(nodes, node => node.tag === "button" && node.textContent === "Reset to baseline").fire("click");
  await until(() => status.textContent.includes("Reset complete"));

  const camera = {
    position: { set(value) { this.value = value; } },
    target: { set(value) { this.value = value; } },
  };
  const beforeRouted = routedTerminalSnapshots;
  const activeSnap = compilation.options.snapshot({ ambientTime: 1.2 });
  slide.graph.scene3D.options.update({ camera }, { values: {}, ambientTime: 1.2 }, activeSnap);
  assert.equal(routedTerminalSnapshots, beforeRouted + 1, "compiled voxel update router must not be overwritten");
  const overview = camera.position.value;
  slide.graph.scene3D.options.update({ camera }, { values: { "--reveal-1": 1 } });
  const yardView = camera.position.value;
  slide.graph.scene3D.options.update({ camera }, { values: { "--reveal-1": 1, "--reveal-2": 1 } });
  const resolvedView = camera.position.value;
  assert.notDeepEqual(yardView, overview);
  assert.notDeepEqual(resolvedView, yardView);

  slide.leave();
  assert.equal(compilation.options.snapshot(), undefined);
  assert.equal(find(nodes, node => node.tag === "button" && node.textContent === "Run to 72 h").disabled, true);
  q.emit(72);
  assert.equal(compilation.options.snapshot(), undefined);
});

test("terminal numeric readouts and prediction comparisons format finite values only", async () => {
  const slide = definition.build({ h });
  const nodes = descendants(slide.el);
  const status = find(nodes, node => node.getAttribute("role") === "status");
  const comparison = find(nodes, node => node.getAttribute("class") === "terminal-comparison");
  const predict = find(nodes, node => node.getAttribute("aria-label") === "Predict the largest accumulated queue at 72 h");
  const q = fakeTerminal();
  slide.enter(1);
  slide.graph.sim.ready({ terminal: q });
  await until(() => status.textContent.includes("Baseline accepted"));
  predict.value = "gate";
  await predict.fire("change");
  await find(nodes, node => node.tag === "button" && node.textContent === "Run to 72 h").fire("click");
  await until(() => status.textContent.includes("Run complete"));
  q.emit(72, { gateQueueHours: 1234.56, cranePressureHours: Infinity, laborHours: NaN });
  assert.match(comparison.textContent, /1,234\.6 queue-hours/);
  assert.match(comparison.textContent, /led with unavailable/);
  assert.ok(nodes.some(node => node.textContent.includes("labor use unavailable crew-hours")));
  q.emit(72, { gateQueueHours: undefined, cranePressureHours: null, laborHours: undefined });
  assert.match(comparison.textContent, /Export trucks at the gate \(unavailable\)/);
  assert.match(comparison.textContent, /led with unavailable/);
  assert.ok(nodes.every(node => !/NaN|Infinity/.test(node.textContent)));
  slide.leave();
});
