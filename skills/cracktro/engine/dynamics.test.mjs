import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker, stateAt } from "../sim.mjs";

const options = spec => ({ ...spec, worker: nodeWorker(new URL(spec.model, import.meta.url)) });
function create(t, config) {
  const sim = CracktroSim.create(options(CracktroSim.dynamics(config)));
  t.after(() => sim.close());
  return sim;
}

test("shared supply, saturation and simultaneous transfers preserve the closed total", async t => {
  const sim = create(t, {
    interval: 0.5,
    stocks: [
      { name: "a", initial: 6 }, { name: "b", initial: 0, capacity: 1 },
      { name: "c", initial: 8 }, { name: "d", initial: 0 },
    ],
    flows: [
      { name: "ab", from: "a", to: "b", rate: { value: 8 } },
      { name: "ac", from: "a", to: "c", rate: { value: 16 } },
      { name: "bd", from: "b", to: "d", rate: { value: 8 } },
    ],
  });
  await sim.ready;
  await sim.step(2);
  const { history } = await stateAt(sim, 2);
  assert.deepEqual(history[0].flows, [2, 8, 0]);
  assert.deepEqual(history[1].stocks, [1, 1, 12, 0]);
  assert.equal(history[1].flows[0], 0, "the same tick's departures do not free up space");
  assert.equal(history[2].stocks[3], 1);
  for (const { stocks } of history) assert.equal(stocks.reduce((x, y) => x + y), 14);
});

const feedback = {
  interval: 0.25, historyLimit: 2,
  stocks: [{ name: "x", initial: 2 }],
  auxiliaries: [
    { name: "remembered", equation: { ref: "x", lag: 3 } },
    { name: "elapsed", equation: { ref: "time" } },
  ],
  flows: [{ name: "growth", to: "x", rate: { ref: "remembered" } }],
};

test("delayed feedback outlives the display window and reproduces across backward seek", async t => {
  const sim = create(t, feedback);
  await sim.ready;
  await sim.step(5);
  const { history } = await stateAt(sim, 5);
  assert.deepEqual(history, [
    { time: 1, stocks: [4], auxiliaries: [2.5, 1], flows: [2.5] },
    { time: 1.25, stocks: [4.625], auxiliaries: [3, 1.25], flows: [3] },
  ]);
  await sim.step(100);
  const end = await stateAt(sim, 105);
  const rewind = await sim.seek({ step: 69 });
  assert.ok(rewind.exact && rewind.reproducible);
  assert.equal((await stateAt(sim, 69)).time, 17.25);
  await sim.seek({ time: 105 });
  assert.deepEqual(await stateAt(sim, 105), end);
});

test("the synchronized maintenance lab trades early output for lower debt and later productivity", async t => {
  let lab;
  globalThis.window = { CracktroDeck: { slide(mod) {
    lab = mod.build({
      simLab: spec => ({ id: mod.id, ...spec, el: { querySelectorAll: () => [], append() {} } }),
      s: () => ({}), preview: el => el,
    });
  } } };
  try { await import("../starter/deck/dynamics.js"); }
  finally { delete globalThis.window; }
  const [a, b] = lab.scenarios(CracktroSim);
  const { sims: group } = CracktroSim.attach({ id: lab.id }, {
    sync: true, autostart: false, sims: { baseline: options(a), maintenance: options(b) },
  });
  t.after(() => group.close());
  await group.open();
  const { clock, sims: { baseline, maintenance } } = group;
  const states = () => [baseline.latest().state, maintenance.latest().state];
  await clock.step();
  // Same first interval as Dynamics.maintenance_tradeoff.
  const expected = [[20.6, 3], [19.325, 2.25]];
  states().forEach((s, i) => s.stocks.forEach(({ value }, j) => assert.ok(Math.abs(value - expected[i][j]) < 1e-12)));
  await clock.seek(lab.steps * 5);
  const [featuresOnly, invested] = states();
  assert.equal(featuresOnly.time, 25);
  assert.equal(invested.time, featuresOnly.time);
  assert.ok(invested.stocks[0].value < featuresOnly.stocks[0].value);
  assert.ok(invested.auxiliaries[0].value > featuresOnly.auxiliaries[0].value);
  assert.ok(invested.stocks[1].value > featuresOnly.stocks[1].value);
  await clock.seek(0);
  await clock.step(lab.steps * 5);
  assert.deepEqual(states(), [featuresOnly, invested]);
});

test("invalid bounds, algebraic cycles, endpoint errors and malformed equations are rejected", async t => {
  const sim = create(t, feedback);
  await sim.ready;
  const flow = feedback.flows[0];
  let deep = { value: 0 };
  for (let i = 0; i < 12; i++) deep = { op: "max", args: [deep, { value: 1 }] };
  for (const bad of [
    { interval: 0 }, { interval: Infinity }, { historyLimit: 129 },
    { stocks: [{ name: "x", initial: 3, capacity: 2 }] },
    { stocks: [{ name: "x" }] }, { stocks: [...feedback.stocks, ...feedback.stocks] },
    { auxiliaries: [{ name: "remembered", equation: { ref: "remembered" } }] },
    { flows: [{ ...flow, from: "unknown" }] }, { flows: [{ ...flow, from: "x" }] },
    ...[
      { op: "unknown", args: [{ value: 1 }, { value: 2 }] },
      { op: "mul", args: [{ value: 1 }] }, { ref: "x", value: 2 },
      { ref: "x", lag: 257 }, { ref: "time", lag: 1 }, { value: -1 },
      { op: "div", args: [{ value: 1 }, { value: 0 }] },
      { formula: "x + 1" }, deep,
    ].map(rate => ({ flows: [{ ...flow, rate }] })),
  ]) {
    await assert.rejects(sim.reset({ config: { ...feedback, ...bad } }), { codeName: "INVALID_ARGUMENT" });
  }
});

test("an equation that becomes singular fails the step rather than publishing infinity", async t => {
  const sim = create(t, {
    stocks: [{ name: "balance", initial: 1 }],
    flows: [{ name: "drain", from: "balance", rate: { op: "div", args: [{ value: 1 }, { ref: "balance" }] } }],
  });
  await sim.ready;
  await assert.rejects(sim.step(), { codeName: "INVALID_ARGUMENT", message: /div must be finite/ });
});

test("cancellation interrupts a long sequence of bounded steps", async t => {
  const sim = create(t, { ...feedback, flows: [{ name: "fill", to: "x", rate: { value: 1 } }] });
  await sim.ready;
  const interrupted = assert.rejects(sim.step(100_000_000), { codeName: "CANCELLED" });
  assert.equal((await sim.cancel("leaving")).status, "CANCELLED");
  await interrupted;
});
