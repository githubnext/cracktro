import assert from "node:assert/strict";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../../../skills/cracktro/sim.mjs";

const model = new URL("../sim/terminal.js", import.meta.url);

function create(config = {}, seed = 41) {
  return CracktroSim.create({ name: "terminal", worker: nodeWorker(model), config, seed });
}

async function seekState(sim, time) {
  let off;
  let timer;
  const snapshot = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`missing snapshot at ${time}`)), 5000);
    off = sim.subscribe(s => { if (s.position.time === time) resolve(s.state); });
  });
  try {
    await sim.seek({ time });
    return await snapshot;
  } finally {
    clearTimeout(timer);
    off();
  }
}

async function inputState(sim, values) {
  const sequence = sim.latest()?.sequence ?? 0;
  let off;
  let timer;
  const snapshot = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error("missing input snapshot")), 5000);
    off = sim.subscribe(s => { if (s.sequence > sequence) resolve(s); });
  });
  try {
    await sim.input(values);
    return await snapshot;
  } finally {
    clearTimeout(timer);
    off();
  }
}

function invariants(s) {
  assert.equal(s.arrived, s.onVessels + s.gateWaiting + s.yard + s.departed);
  assert.equal(s.handled, s.yard + s.departed);
  assert.equal(s.importArrived, s.importOnVessels + s.importYard + s.importDeparted);
  assert.equal(s.exportArrived, s.gateWaiting + s.exportYard + s.exportDeparted);
  assert.equal(s.transshipmentArrived, s.transshipmentOnVessels + s.transshipmentYard + s.transshipmentDeparted);
  assert.equal(s.departed, s.truckDeparted + s.railDeparted + s.vesselDeparted);
  assert.equal(s.vesselDeparted, s.exportDeparted + s.transshipmentDeparted);
  assert.equal(s.yardReserved, s.yard + s.unloadingCranes + s.gateBusy);
  assert.equal(s.busyCranes, s.unloadingCranes + s.loadingCranes);
  assert.ok(s.yardReserved <= s.yardCapacity);
  assert.ok(s.peakYardReserved <= s.yardCapacity);
  assert.ok(s.busyCranes <= s.cranes);
  assert.ok(s.occupiedBerths <= s.berths);
}

test("same seed and config reproduce state, including after rewind", async () => {
  const sims = [create(), create()];
  try {
    await Promise.all(sims.map(s => s.ready));
    const [a, b] = await Promise.all(sims.map(s => seekState(s, 48)));
    assert.deepEqual(a, b);
    assert.ok(a.arrived > 0 && a.handled > 0 && a.departed > 0);
    invariants(a);
    await seekState(sims[0], 12);
    assert.deepEqual(await seekState(sims[0], 48), a);
  } finally {
    await Promise.all(sims.map(s => s.close()));
  }
});

test("paired modes share the exogenous trace and obey conservation throughout", async () => {
  const sims = ["breakbulk", "container"].map(mode => create({
    mode, demand: 10, cranes: 3, berths: 2, yardCapacity: 8, railShare: 0.5, horizon: 48,
  }));
  try {
    await Promise.all(sims.map(s => s.ready));
    for (const time of [2, 8, 16, 24, 36, 48]) {
      const [a, b] = await Promise.all(sims.map(s => seekState(s, time)));
      assert.deepEqual(a.arrivals, b.arrivals);
      assert.deepEqual(a.gateArrivals, b.gateArrivals);
      assert.equal(a.arrived, b.arrived);
      invariants(a);
      invariants(b);
      if (time === 48) {
        assert.ok(b.handled > a.handled);
        assert.ok(a.handlingMoves > 0 && a.laborHours > 0);
        assert.ok(b.peakYardReserved > 0 && b.bottleneck !== "none");
      }
    }
  } finally {
    await Promise.all(sims.map(s => s.close()));
  }
});

test("crane and rail capacity choices change outcomes without changing arrivals", async () => {
  const configs = [
    { mode: "breakbulk", cranes: 1, railShare: 0 },
    { mode: "breakbulk", cranes: 4, railShare: 0 },
    { mode: "breakbulk", cranes: 4, railShare: 0.5 },
  ].map(c => ({ ...c, demand: 8, gateDemand: 0, berths: 3, yardCapacity: 100, horizon: 72 }));
  const sims = configs.map(c => create(c));
  try {
    await Promise.all(sims.map(s => s.ready));
    const [one, four, rail] = await Promise.all(sims.map(s => seekState(s, 72)));
    const arrivals = s => s.arrivals.map(({ time, cargo }) => ({ time, cargo }));
    assert.deepEqual(arrivals(one), arrivals(four));
    assert.deepEqual(arrivals(four), arrivals(rail));
    assert.ok(four.handled > one.handled);
    assert.ok(rail.railDeparted > 0);
    assert.ok(rail.departed > four.departed);
    [one, four, rail].forEach(invariants);
  } finally {
    await Promise.all(sims.map(s => s.close()));
  }
});

test("empty demand, smallest yard and invalid configurations have explicit boundaries", async () => {
  const empty = create({ demand: 0, gateDemand: 0, horizon: 1, railShare: 0 });
  const tight = create({ demand: 24, cranes: 8, berths: 8, yardCapacity: 1, horizon: 24, railShare: 1 });
  const invalid = create({ yardCapacity: 0 });
  try {
    await Promise.all([empty.ready, tight.ready]);
    await assert.rejects(invalid.ready, /Invalid terminal configuration/);
    const [a, b] = await Promise.all([seekState(empty, 1), seekState(tight, 24)]);
    invariants(a); invariants(b);
    assert.equal(a.arrived, 0);
    assert.deepEqual(a.arrivals, []);
    assert.equal(a.bottleneck, "none");
    assert.equal(b.peakYardReserved, 1);
    assert.equal(b.truckDeparted, 0);
  } finally {
    await Promise.all([empty.close(), tight.close(), invalid.close()]);
  }
});

test("seeded gate arrivals and three cargo flows share resources and conserve each class", async () => {
  const config = { demand: 8, gateDemand: 20, cranes: 4, berths: 3, yardCapacity: 100, horizon: 120 };
  const sims = [create(config, 17), create(config, 17), create(config, 18)];
  try {
    await Promise.all(sims.map(s => s.ready));
    for (const time of [12, 36, 72, 120]) {
      const [a, b, other] = await Promise.all(sims.map(s => seekState(s, time)));
      assert.deepEqual(a, b);
      assert.notDeepEqual(a.gateArrivals, other.gateArrivals);
      assert.ok(a.gateArrivals.length > 10);
      const gaps = a.gateArrivals.slice(1).map((t, i) => t - a.gateArrivals[i]);
      assert.ok(new Set(gaps.map(gap => gap.toFixed(5))).size > 1);
      [a, b, other].forEach(invariants);
      if (time === 120) {
        assert.ok(a.importArrived > 0 && a.exportArrived > 0 && a.transshipmentArrived > 0);
        assert.ok(a.importDeparted > 0 && a.exportDeparted > 0 && a.transshipmentDeparted > 0);
        assert.equal(a.transshipmentSecondLifts, a.transshipmentDeparted);
        assert.equal(a.handlingMoves, a.handled + a.departed);
      }
    }
  } finally {
    await Promise.all(sims.map(s => s.close()));
  }
});

test("gate trucks queue against a bounded shared yard", async () => {
  const sim = create({ demand: 4, gateDemand: 48, cranes: 1, berths: 1, yardCapacity: 1, horizon: 48 });
  try {
    await sim.ready;
    const state = await seekState(sim, 48);
    invariants(state);
    assert.ok(state.exportArrived > 0);
    assert.ok(state.gateWaiting > 0);
    assert.ok(state.gateQueueHours > 0);
    assert.equal(state.peakYardReserved, 1);
  } finally {
    await sim.close();
  }
});

test("reader controls drain reductions and outage safely, then resume immediately", async () => {
  const sim = create({
    mode: "breakbulk", demand: 24, gateDemand: 48, cranes: 6, berths: 3,
    yardCapacity: 40, horizon: 48,
  });
  try {
    const info = await sim.ready;
    assert.deepEqual(info.inputs.map(d => d.name),
      ["cranes", "berths", "yardCapacity", "railShare", "craneOutage", "gateBurst",
        "vesselBurst", "outboundCapacity", "yardPriority"]);
    const before = await seekState(sim, 12);
    assert.ok(before.busyCranes > 1 && before.occupiedBerths > 1 && before.yardReserved > 1);
    const changed = await inputState(sim, {
      cranes: 1, berths: 1, yardCapacity: 1, railShare: 1, craneOutage: true,
    });
    const s = changed.state;
    assert.equal(s.requestedCranes, 1);
    assert.equal(s.requestedBerths, 1);
    assert.equal(s.requestedYardCapacity, 1);
    assert.equal(s.cranes, before.busyCranes);
    assert.equal(s.berths, before.occupiedBerths);
    assert.equal(s.yardCapacity, before.yardReserved);
    assert.equal(s.craneOutage, true);
    assert.equal(changed.inputs.railShare, 1);
    assert.deepEqual(s.arrivals, before.arrivals);
    assert.deepEqual(s.gateArrivals, before.gateArrivals);
    invariants({ ...s, peakYardReserved: 0 });
    const drained = await seekState(sim, 14);
    assert.equal(drained.busyCranes, 0);
    assert.equal(drained.cranes, 0);
    assert.ok(drained.yardReserved <= drained.yardCapacity);
    assert.ok(drained.occupiedBerths <= drained.berths);
    const restored = (await inputState(sim, {
      craneOutage: false, cranes: 4, berths: 3, yardCapacity: 60,
    })).state;
    assert.equal(restored.cranes, 4);
    assert.equal(restored.berths, 3);
    assert.equal(restored.yardCapacity, 60);
    assert.ok(restored.busyCranes > 0);
    invariants(restored);
  } finally {
    await sim.close();
  }
});

test("bounded gate burst and settings rewind and replay without changing seeded traces", async () => {
  const sim = create({ cranes: 3, berths: 2, yardCapacity: 25, horizon: 48 }, 13);
  try {
    await sim.ready;
    const before = await seekState(sim, 5);
    const changed = await inputState(sim, { cranes: 1, railShare: 0.9, gateBurst: 7 });
    assert.deepEqual(changed.state.burstArrivals, Array(7).fill(5));
    assert.equal(changed.state.exportArrived, before.exportArrived + 7);
    assert.deepEqual(changed.state.arrivals, before.arrivals);
    assert.deepEqual(changed.state.gateArrivals, before.gateArrivals);
    assert.equal(changed.inputs.cranes, 1);
    const after = await seekState(sim, 20);
    const rewind = await seekState(sim, 3);
    assert.deepEqual(rewind.burstArrivals, []);
    assert.equal(rewind.requestedCranes, 3);
    assert.deepEqual(await seekState(sim, 20), after);
    await sim.reset();
    const reset = await seekState(sim, 5);
    assert.deepEqual(reset, before);
  } finally {
    await sim.close();
  }
});

test("input boundaries and burst budget reject invalid requests without mutation", async () => {
  const sim = create({ demand: 0, gateDemand: 0, horizon: 24 });
  try {
    await sim.ready;
    await seekState(sim, 1);
    for (const values of [
      { cranes: 0 }, { berths: 9 }, { yardCapacity: 201 }, { railShare: 1.1 },
      { gateBurst: 0 }, { gateBurst: 11 },
      { vesselBurst: 0 }, { vesselBurst: 4 }, { outboundCapacity: 25 },
    ]) {
      await assert.rejects(sim.input(values), e => e.codeName === "OUT_OF_RANGE");
    }
    await assert.rejects(sim.input({ yardPriority: "NOT_A_PRIORITY" }), /expected YardPriority/);
    for (let i = 0; i < 10; i++) await sim.input({ gateBurst: 10 });
    await assert.rejects(sim.input({ gateBurst: 1, cranes: 5 }), /100-truck run limit/);
    const after = await seekState(sim, 2);
    assert.equal(after.burstArrivals.length, 100);
    assert.equal(after.exportArrived, 100);
    assert.equal(after.requestedCranes, 2);
    invariants(after);
    await seekState(sim, 24);
    await assert.rejects(sim.input({ gateBurst: 1 }), /horizon reached/);
  } finally {
    await sim.close();
  }
});

test("vessel arrival bursts are deterministic, bounded, and do not rewrite seeded arrivals", async () => {
  const config = { demand: 8, gateDemand: 12, horizon: 48, yardCapacity: 160 };
  const sims = [create(config, 57), create(config, 57), create(config, 57)];
  try {
    await Promise.all(sims.map(s => s.ready));
    const [baselineAt5, firstBurst, secondBurst] = await Promise.all(sims.map(s => seekState(s, 5)));
    assert.deepEqual(firstBurst, baselineAt5);
    assert.deepEqual(secondBurst, baselineAt5);
    await Promise.all(sims.slice(1).map(s => inputState(s, { vesselBurst: 2 })));
    const scheduled = await seekState(sims[1], 5);
    assert.deepEqual(scheduled.arrivals.slice(0, baselineAt5.arrivals.length), baselineAt5.arrivals);
    assert.deepEqual(scheduled.gateArrivals, baselineAt5.gateArrivals);
    assert.deepEqual(scheduled.vesselBurstArrivals, [5.25, 5.5]);
    const [outcome, repeated, baselineAt12] = await Promise.all([
      seekState(sims[1], 12), seekState(sims[2], 12), seekState(sims[0], 12),
    ]);
    assert.deepEqual(repeated, outcome);
    invariants(outcome);
    assert.deepEqual(outcome.arrivals.slice(0, baselineAt12.arrivals.length), baselineAt12.arrivals);
    assert.deepEqual(outcome.gateArrivals, baselineAt12.gateArrivals);
    assert.equal(outcome.importArrived - baselineAt12.importArrived, 18);
    assert.equal(outcome.transshipmentArrived - baselineAt12.transshipmentArrived, 6);
    const rewound = await seekState(sims[1], 4);
    assert.deepEqual(rewound.vesselBurstArrivals, []);
    assert.deepEqual(await seekState(sims[1], 12), outcome);
    await sims[1].reset();
    assert.deepEqual(await seekState(sims[1], 5), baselineAt5);
  } finally {
    await Promise.all(sims.map(s => s.close()));
  }
});

test("arrival-burst budget and horizon rejection are atomic", async () => {
  const sim = create({ demand: 0, gateDemand: 0, horizon: 8, yardCapacity: 160 });
  try {
    await sim.ready;
    await seekState(sim, 1);
    for (let i = 0; i < 4; i++) await sim.input({ vesselBurst: 3 });
    await assert.rejects(sim.input({ vesselBurst: 1 }), /12-vessel run limit/);
    const full = await seekState(sim, 2);
    assert.equal(full.vesselBurstArrivals.length, 12);
    assert.equal(full.importArrived + full.transshipmentArrived, 144);
    invariants(full);
    await seekState(sim, 7.75);
    await assert.rejects(sim.input({ vesselBurst: 1 }), /reach the horizon/);
    const unchanged = await seekState(sim, 7.75);
    assert.equal(unchanged.vesselBurstArrivals.length, 12);
    assert.equal(unchanged.arrivals.length, 12);
    invariants(unchanged);
  } finally {
    await sim.close();
  }
});

test("outbound load capacity and yard-pick priority change the selected cargo", async () => {
  const base = {
    mode: "breakbulk", demand: 0, gateDemand: 0, cranes: 1, berths: 3,
    yardCapacity: 80, horizon: 12, outboundCapacity: 1, yardPriority: "ARRIVAL_ORDER",
  };
  const priorities = ["ARRIVAL_ORDER", "EXPORTS_FIRST", "TRANSSHIPMENT_FIRST"];
  const sims = priorities.map(yardPriority => create({ ...base, yardPriority }, 11));
  const largerCap = create({ ...base, outboundCapacity: 2 }, 11);
  try {
    await Promise.all([...sims, largerCap].map(s => s.ready));
    for (const worker of [...sims, largerCap]) {
      await worker.input({ gateBurst: 10, vesselBurst: 1 });
      await seekState(worker, 5);
      await inputState(worker, {
        vesselBurst: 1,
        yardPriority: priorities[[...sims, largerCap].indexOf(worker)] ?? "ARRIVAL_ORDER",
      });
    }
    const states = await Promise.all([...sims, largerCap].map(s => seekState(s, 7.25)));
    const [arrivalOrder, exportsFirst, transshipmentFirst, twoLoadCap] = states;
    assert.equal(arrivalOrder.exportDeparted, 2);
    assert.equal(exportsFirst.exportDeparted, 2);
    assert.equal(transshipmentFirst.transshipmentDeparted, 1);
    assert.equal(transshipmentFirst.exportDeparted, 1);
    assert.equal(twoLoadCap.outboundCapacity, 2);
    assert.ok(twoLoadCap.vesselDeparted > arrivalOrder.vesselDeparted);
    states.forEach(invariants);
  } finally {
    await Promise.all([...sims, largerCap].map(s => s.close()));
  }
});
