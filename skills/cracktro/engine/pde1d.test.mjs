import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";

function options(config) {
  const spec = CracktroSim.pde1d(config);
  return { ...spec, seed: 20261215, worker: nodeWorker(new URL(spec.model, import.meta.url)) };
}

function create(t, config) {
  const sim = CracktroSim.create(options(config));
  t.after(() => sim.close());
  return sim;
}

// WatchState can deliver the snapshot after the Step or Seek response under backpressure.
async function stateAt(sim, step) {
  const { promise, resolve, reject } = Promise.withResolvers();
  const timer = setTimeout(() => reject(new Error(`missing snapshot at step ${step}`)), 3000);
  const off = sim.subscribe(s => {
    if (s.runId === sim.runId && s.position.step === step) resolve(s.state);
  });
  try { return await promise; }
  finally { off(); clearTimeout(timer); }
}

const near = (actual, expected, tol = 1e-12) =>
  assert.ok(Math.abs(actual - expected) < tol, `${actual} differs from ${expected} by at least ${tol}`);

test("one periodic substep agrees with the Lean heat pulse and signed upwind fluxes", async t => {
  const values = [1, 0, 0, 0];
  const sim = create(t, { cells: 4, fields: [
    { name: "heat", values, diffusion: 1 },
    { name: "right", values, velocity: 5 },
    { name: "left", values, velocity: -5 },
    { name: "burgers", values, quadratic: 0.5 },
  ] });
  await sim.ready;
  await sim.step();
  const { dx, fields } = await stateAt(sim, 1);
  assert.equal(dx, 0.25);
  const expected = [[17/25, 4/25, 0, 4/25], [0.8, 0.2, 0, 0], [0.8, 0, 0, 0.2], [0.96, 0.03, 0, 0.01]];
  fields.forEach(({ integral, values }, j) => {
    near(integral, 0.25);
    assert.equal(values.length, 4);
    values.forEach((x, i) => near(x, expected[j][i]));
  });
});

test("diffusion subcycles on fine grids; sealed faces conserve the integral", async t => {
  const sim = create(t, { cells: 100, boundary: "closed", fields: [
    { name: "pulse", values: [1, ...Array(99).fill(0)], diffusion: 0.5 },
  ] });
  await sim.ready;
  await sim.step(5);
  const [pulse] = (await stateAt(sim, 5)).fields;
  assert.equal(pulse.inlet, 0);
  assert.equal(pulse.outlet, 0);
  near(pulse.integral, 0.01);
  assert.ok(pulse.values.every(x => x >= 0 && x < 1));
  assert.ok(pulse.values[0] > pulse.values[99]);
});

test("open boundary integrals use actual face fluxes; reaction rows update simultaneously", async t => {
  const sim = create(t, { cells: 4, boundary: "open", fields: [
    { name: "transport", velocity: 1, left: 2, initial: 1 },
    { name: "a", initial: 5, reaction: [0, -2, 0] },
    { name: "b", source: 1, reaction: [0, 2, 0] },
  ] });
  await sim.ready;
  await sim.step();
  const [flow, a, b] = (await stateAt(sim, 1)).fields;
  near(flow.inlet, 0.02);
  near(flow.outlet, 0.01);
  near(flow.integral, 1 + flow.inlet - flow.outlet);
  near(a.integral, 4.9);
  near(b.integral, 0.11);
});

const road = (metered, demand = 0.016) => ({ cells: 300, traffic: { ramps: [0.22, 0.5, 0.78], metered, demand } });

test("without ramp demand the factory equilibrium holds; metering changes replay across checkpoints", async t => {
  const sim = create(t, road(false, 0));
  await sim.ready;
  await sim.seek({ time: 4 });
  const { fields: [r, q], traffic } = await stateAt(sim, 400);
  near(traffic.throughput, 0.077);
  near(traffic.speed, 0.9429812001, 1e-9);
  near(r.integral, 0.077 / traffic.speed);
  near(q.integral, 0.077);
  await sim.reset({ config: road(false) });
  await sim.step(70);
  await sim.commands.SetMetering({ enabled: true });
  await sim.step(120);
  const after = await stateAt(sim, 190);
  assert.equal(after.traffic.metered, true);
  await sim.seek({ step: 65 });
  assert.equal((await stateAt(sim, 65)).traffic.metered, false);
  await sim.seek({ step: 190 });
  assert.deepEqual(await stateAt(sim, 190), after);
});

test("two attached factory roads share seeded arrivals and reproduce the reference regimes", async t => {
  const slide = CracktroSim.attach({ id: "comparison" }, {
    autostart: false, sims: { free: options(road(false)), metered: options(road(true)) },
  });
  t.after(() => slide.sims.close());
  await slide.sims.open();
  const { free, metered } = slide.sims.sims;
  // Source worker at t=40, direct seek. Its particle RNG affects arrivals, so compare regimes, not exact draws.
  for (const [sim, throughput, speed] of [[free, 0.08177, 0.09169], [metered, 0.12459, 0.73623]]) {
    const result = await sim.seek({ time: 40 });
    assert.deepEqual(result.reached, { time: 40, step: 4000 });
    const { traffic, fields: [density] } = await stateAt(sim, 4000);
    near(traffic.throughput, throughput, 0.005);
    near(traffic.speed, speed, 0.025);
    for (const ramp of traffic.ramps) {
      near(ramp.queue + ramp.merged, ramp.arrived);
      assert.ok(ramp.meter >= 0 && ramp.meter <= 0.045);
    }
    near(density.integral, 0.077 / 0.9429812001 + density.inlet - density.outlet +
      traffic.ramps.reduce((sum, r) => sum + r.merged, 0), 1e-9);
  }
  const arrivals = sim => sim.latest().state.traffic.ramps.map(r => r.arrived);
  assert.deepEqual(arrivals(free), arrivals(metered));
  await slide.sims.close();
  assert.ok(free.closed && metered.closed);
});

test("malformed grids, fields, boundaries, traffic and unknown operators fail initialization", async t => {
  for (const config of [
    { cells: 1, fields: [{ name: "u" }] },
    { fields: [{ name: "u", values: [1, 2] }] },
    { fields: [{ name: "u", diffusion: -1 }] },
    { fields: [{ name: "u", velocity: Infinity }] },
    { fields: [{ name: "u", reaction: [1, 2] }] },
    { fields: [{ name: "u", left: 1 }] },
    { fields: [{ name: "u", formula: "unknown" }] },
    { fields: [{ name: "u" }], traffic: {} },
    { traffic: { ramps: [0.9] } },
    { traffic: { relaxation: 0 } },
  ]) {
    const sim = create(t, { cells: 16, ...config });
    await assert.rejects(sim.ready, { codeName: "INVALID_ARGUMENT" });
    await sim.close();
  }
});
