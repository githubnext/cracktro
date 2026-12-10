import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";

const here = (/** @type {string} */ p) => fileURLToPath(new URL(p, import.meta.url));
const QUEUE = here("../sim/work-queue.js"), HANDSHAKE = here("../sim/handshake.js"), PI = here("../sim/monte-carlo.js");
const sleep = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));
const until = async (/** @type {() => any} */ fn, ms = 3000) => {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error("timed out waiting");
    await sleep(5);
  }
};
/** Wraps nodeWorker so a test can check that every spawned thread really exited. */
const tracked = (/** @type {any} */ model) => {
  const spawned = /** @type {any[]} */ ([]);
  const make = nodeWorker(model);
  return { spawned, worker: () => { const w = make(); spawned.push(w); return w; } };
};
const allExited = (/** @type {any[]} */ ws) => until(() => ws.every(w => w.exited));

test("sim.proto is the generated contract", () => {
  const proto = readFileSync(here("sim.proto"), "utf8");
  assert.ok(proto.endsWith(CracktroSim.toProto(CracktroSim.CONTRACT, { name: "Simulator", methods: CracktroSim.METHODS })),
    "regenerate engine/sim.proto from engine/sim.js (see simulator.md, Protocol)");
  for (const m of ["Initialize", "Start", "Pause", "Resume", "Reset", "Step", "Seek", "SetSpeed", "Cancel", "Dispose"])
    assert.match(proto, new RegExp(`rpc ${m}\\(`));
  assert.match(proto, /rpc WatchState\(WatchStateRequest\) returns \(stream StateSnapshot\);/);
});

test("the typed contract rejects unknown fields, wrong types and unknown enums; payloads use the proto3 JSON mapping", () => {
  const { CONTRACT, coerce, toJson, fromJson } = CracktroSim;
  assert.throws(() => coerce(CONTRACT, "StepRequest", { count: 1, extra: 2 }), e => e.codeName === "INVALID_ARGUMENT");
  assert.throws(() => coerce(CONTRACT, "StepRequest", { count: "3" }), e => e.codeName === "INVALID_ARGUMENT");
  assert.throws(() => coerce(CONTRACT, "StepRequest", { count: -1 }), e => e.codeName === "INVALID_ARGUMENT");
  assert.throws(() => coerce(CONTRACT, "ControlResponse", { status: "NAPPING" }), e => e.codeName === "INVALID_ARGUMENT");
  const msg = { status: "RUNNING", position: { time: 12.5, step: 7 }, runId: "r1", speed: 2 };
  const json = toJson(CONTRACT, "ControlResponse", coerce(CONTRACT, "ControlResponse", msg));
  assert.equal(json.position.step, "7", "int64 is a decimal string");
  assert.equal(json.status, "RUNNING", "enums are names");
  assert.deepEqual(fromJson(CONTRACT, "ControlResponse", JSON.parse(JSON.stringify(json))), coerce(CONTRACT, "ControlResponse", msg));
  assert.equal(fromJson(CONTRACT, "ControlResponse", { status: 2, speed: "Infinity" }).speed, Infinity);
  assert.throws(() => fromJson(CONTRACT, "StepRequest", { count: 1, extra: 2 }), e => e.codeName === "INVALID_ARGUMENT");
  assert.throws(() => fromJson(CONTRACT, "StepRequest", { count: "1.5" }), e => e.codeName === "INVALID_ARGUMENT");
  const schema = CracktroSim.compile({ package: "t.v1", messages: { B: { data: [1, "bytes"] } } });
  const b = toJson(schema, "B", { data: new Uint8Array([1, 2, 255]) });
  assert.equal(b.data, "AQL/");
  assert.deepEqual([...fromJson(schema, "B", b).data], [1, 2, 255]);
});

test("unary control RPCs and the WatchState stream carry full, monotonic snapshots", async () => {
  const t = tracked(QUEUE);
  const sim = CracktroSim.create({ name: "q", worker: t.worker, seed: 7, config: { workers: 2 } });
  const info = await sim.ready;
  assert.equal(info.service, "cracktro.sim.examples.v1.WorkQueue");
  assert.ok(info.methods.some((/** @type {any} */ m) => m.name === "Inject"));
  const seen = /** @type {any[]} */ ([]);
  sim.subscribe(s => seen.push(s));
  const r = await sim.step(10);
  assert.equal(r.position.step, 10);
  await until(() => sim.latest()?.position.step === 10);
  const s = /** @type {any} */ (sim.latest());
  assert.equal(s.instanceId, sim.instanceId);
  assert.equal(s.runId, sim.runId);
  assert.equal(typeof s.state.served, "number");
  assert.ok(Object.isFrozen(s));
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i].sequence > seen[i - 1].sequence);
  const injected = await sim.commands.Inject({ count: 3 });
  assert.deepEqual(Object.keys(injected), ["queued"]);
  assert.equal(typeof injected.queued, "number");
  await assert.rejects(sim.call("Inject", { bogus: 1 }), (/** @type {any} */ e) => e.codeName === "INVALID_ARGUMENT");
  await assert.rejects(sim.call("Nope"), (/** @type {any} */ e) => e.codeName === "UNIMPLEMENTED");
  await sim.close();
  assert.equal(sim.stats().terminated, "disposed");
  await allExited(t.spawned);
});

test("every frame on the wire is JSON text", async () => {
  const frames = /** @type {any[]} */ ([]);
  const sim = CracktroSim.create({
    name: "json", seed: 3,
    worker: () => {
      const w = nodeWorker(HANDSHAKE)();
      const post = w.postMessage.bind(w);
      w.postMessage = (/** @type {any} */ m) => { frames.push(m); post(m); };
      w.addEventListener("message", (/** @type {any} */ e) => frames.push(e.data));
      return w;
    },
  });
  await sim.ready;
  await sim.commands.Connect({});
  await sim.step(3);
  await until(() => sim.latest()?.position.step === 3);
  await sim.close();
  assert.ok(frames.length > 4);
  for (const f of frames) assert.equal(typeof f, "string");
  const snap = frames.map(f => JSON.parse(f)).find(f => f.k === "msg" && f.p?.position);
  assert.equal(typeof snap.p.sequence, "string", "uint64 sequence uses the proto3 JSON string form");
  assert.equal(typeof snap.p.state["@type"], "string");
});

test("concurrent instances keep independent workers, runs, clocks and state", async () => {
  const t = tracked(QUEUE);
  const sims = [1, 2, 3].map(seed => CracktroSim.create({ name: `q${seed}`, slide: "concurrent", worker: t.worker, seed, config: { workers: seed } }));
  await Promise.all(sims.map(s => s.ready));
  assert.equal(new Set(sims.map(s => s.runId)).size, 3);
  await Promise.all(sims.map((s, i) => s.step(5 * (i + 1))));
  assert.deepEqual(sims.map(s => s.position.step), [5, 10, 15]);
  assert.deepEqual(CracktroSim.diagnostics().instances.filter((/** @type {any} */ i) => i.slide === "concurrent").map((/** @type {any} */ i) => i.locator),
    ["concurrent/q1@step=5", "concurrent/q2@step=10", "concurrent/q3@step=15"]);
  await Promise.all(sims.map(s => s.close()));
  await allExited(t.spawned);
});

test("clock control: step, seek forward and back, speed, and honest reports for unreachable positions", async () => {
  const q = CracktroSim.create({ name: "clock", worker: nodeWorker(QUEUE), seed: 11, config: { workers: 2 } });
  await q.ready;
  assert.equal(q.capabilities?.backwardSeek, true);
  const fwd = await q.seek({ time: 40 });
  assert.ok(fwd.reached.time >= 40 || fwd.reason);
  await until(() => (q.latest()?.position.time ?? 0) === fwd.reached.time);
  const at40 = q.latest()?.state;
  await q.seek({ time: 80 });
  const back = await q.seek({ time: 40 });
  assert.equal(back.reproducible, true);
  assert.deepEqual(back.reached, fwd.reached);
  await until(() => q.latest()?.position.time === back.reached.time);
  assert.deepEqual(q.latest()?.state, at40, "deterministic backward seek reproduces the state");
  assert.equal((await q.setSpeed(50)).speed, 50);
  await q.start();
  await sleep(150);
  const p = await q.pause();
  assert.equal(p.status, "PAUSED");
  assert.ok(p.position.time > back.reached.time, "running advances logical time");
  await q.close();

  const pi = CracktroSim.create({ name: "pi", worker: nodeWorker(PI), config: { batch: 10_000 } });
  await pi.ready;
  assert.equal(pi.capabilities?.backwardSeek, false);
  await pi.step(4);
  const r = await pi.seek({ step: 1 });
  assert.equal(r.exact, false);
  assert.equal(r.reached.step, 4, "an unsupported backward seek stays where it is");
  assert.match(r.reason, /backward/i);
  await pi.close();
});

test("commands are journaled so a backward seek replays them deterministically", async () => {
  const q = CracktroSim.create({ name: "journal", worker: nodeWorker(QUEUE), seed: 5, config: { workers: 1 } });
  await q.ready;
  await q.step(20);
  await q.commands.Inject({ count: 9 });
  await q.step(20);
  const target = q.position;
  await until(() => q.latest()?.position.step === target.step);
  const before = q.latest()?.state;
  await q.seek({ step: 5 });
  const again = await q.seek({ step: target.step });
  assert.equal(again.reached.step, target.step);
  await until(() => q.latest()?.position.step === target.step);
  assert.deepEqual(q.latest()?.state, before);
  await q.close();
});

/** A deterministic counter with a rate input, a mode choice and a one-shot "kick" trigger. */
const INPUTS = (/** @type {any} */ Sim) => Sim.simulator({
  service: "t.v1.Inputs", capabilities: { deterministic: true, replay: true, backwardSeek: true },
  types: { State: { total: [1, "double"], rate: [2, "double"], kicks: [3, "uint32"] },
    Input: { rate: [1, "double"], on: [2, "bool"], mode: [3, "Mode"], kick: [4, "uint32"] } },
  enums: { Mode: ["SLOW", "FAST"] },
  state: "State", input: "Input",
  inputs: { rate: { label: "Rate", min: 0, max: 10, default: 2, unit: "/s", control: "knob" }, on: { label: "On", default: true },
    mode: { label: "Mode" }, kick: { label: "Kick", trigger: true, min: 1, max: 100, default: 5 } },
  init: () => ({ total: 0, rate: 0, on: false, kicks: 0, applies: 0 }),
  onInput(/** @type {any} */ s, /** @type {any} */ v) {
    s.applies++;
    if (v.rate !== undefined) s.rate = v.rate;
    if (v.on !== undefined) s.on = v.on;
    if (v.kick) { s.total += v.kick; s.kicks++; }
  },
  step(/** @type {any} */ s) { if (s.on) s.total += s.rate; },
  publicState: (/** @type {any} */ s) => ({ total: s.total, rate: s.rate, kicks: s.kicks }),
});

test("Input: declared widgets, typed and range-checked values, defaults, triggers and replay", async () => {
  const sim = CracktroSim.create({ name: "inputs", worker: nodeWorker(INPUTS) });
  const info = await sim.ready;
  assert.equal(info.inputType, "Input");
  assert.deepEqual(info.inputs.map((/** @type {any} */ d) => [d.name, d.kind]), [["rate", "RANGE"], ["on", "TOGGLE"], ["mode", "CHOICE"], ["kick", "TRIGGER"]]);
  assert.deepEqual(info.inputs[2].choices, ["SLOW", "FAST"]);
  assert.deepEqual(info.inputs.map((/** @type {any} */ d) => d.control), ["knob", "", "", ""], "control hints travel in the descriptor");
  await until(() => sim.latest()?.inputs);
  assert.deepEqual(sim.latest()?.inputs, { rate: 2, on: true, mode: "SLOW" }, "defaults applied at init; triggers are not state");
  await assert.rejects(sim.input({ rate: 11 }), (/** @type {any} */ e) => e.codeName === "OUT_OF_RANGE");
  await assert.rejects(sim.input({ rate: "3" }), (/** @type {any} */ e) => e.codeName === "INVALID_ARGUMENT");
  await assert.rejects(sim.input({ speed: 3 }), (/** @type {any} */ e) => e.codeName === "INVALID_ARGUMENT");
  await sim.step(3);
  const res = await sim.input({ rate: 4 });
  assert.deepEqual(res.applied, { rate: 4 });
  await sim.input({ kick: 5 });
  await sim.step(2);
  await until(() => sim.latest()?.position.step === 5);
  const before = sim.latest();
  assert.equal(before?.state.total, 3 * 2 + 5 + 2 * 4);
  assert.deepEqual(before?.inputs, { rate: 4, on: true, mode: "SLOW" });
  // Replay re-applies the journaled inputs at the step they ran, so the timeline is reproduced exactly.
  await sim.seek({ step: 1 });
  await until(() => sim.latest()?.position.step === 1);
  assert.equal(sim.latest()?.inputs.rate, 2, "seeking back restores the inputs in effect at that step");
  await sim.seek({ step: 5 });
  await until(() => sim.latest()?.position.step === 5);
  assert.deepEqual(sim.latest()?.state, before?.state);
  await sim.close();
});

test("Input: a dragged control coalesces latest-wins while a request is in flight; bad declarations are refused", async () => {
  const sim = CracktroSim.create({ name: "drag", worker: nodeWorker(INPUTS) });
  await sim.ready;
  const sent = [1, 2, 3, 4, 5, 6].map(rate => sim.input({ rate }));
  await Promise.all(sent);
  const calls = sim.stats().rpc.Input.count;
  assert.ok(calls <= 3, `6 rapid values became ${calls} RPCs`);
  await until(() => sim.latest()?.inputs.rate === 6);
  await sim.close();
  const base = { service: "t.v1.Bad", types: { S: {}, I: { n: [1, "uint32"] } }, state: "S", init: () => ({}), step() {}, publicState: () => ({}) };
  assert.throws(() => CracktroSim.host({ ...base, input: "I", inputs: { n: { min: 0, max: 5 } } }), /onInput/);
  assert.throws(() => CracktroSim.host({ ...base, input: "I", onInput() {}, inputs: {} }), /needs an inputs entry/);
  assert.throws(() => CracktroSim.host({ ...base, input: "I", onInput() {}, inputs: { n: { max: 5 } } }), /min < max/);
  assert.throws(() => CracktroSim.host({ ...base, inputs: { n: {} } }), /input message type/);
  assert.throws(() => CracktroSim.host({ ...base, input: "I", onInput() {}, inputs: { n: { min: 0, max: 5, control: "switch" } } }),
    /control "switch" does not fit a RANGE input/);
});

test("instrumented clients emit User Timing perf markers per RPC", async () => {
  CracktroSim.instrument(true);
  try {
    const sim = CracktroSim.create({ name: "marks", worker: nodeWorker(INPUTS) });
    await sim.ready;
    await sim.step(2);
    const names = performance.getEntriesByType("measure").map(m => m.name).filter(n => n.startsWith("cracktro-sim "));
    assert.ok(names.some(n => n.endsWith(" Step") && n.includes("marks")), names.join(", "));
    await sim.close();
  } finally { CracktroSim.instrument(false); performance.clearMeasures(); }
});

test("nondeterministic simulators are allowed and say so", async () => {
  const runs = await Promise.all([1, 2].map(async i => {
    const pi = CracktroSim.create({ name: `nd${i}`, worker: nodeWorker(PI), seed: 1, config: { batch: 50_000 } });
    await pi.ready;
    await pi.step(2);
    await until(() => pi.latest()?.position.step === 2);
    const s = pi.latest()?.state;
    const caps = pi.capabilities;
    await pi.close();
    return { s, caps };
  }));
  assert.equal(runs[0].caps?.deterministic, false);
  assert.equal(runs[0].caps?.replay, false);
  assert.notEqual(runs[0].s.inside, runs[1].s.inside, "same seed, different Math.random() samples");
});

test("Cancel stops a long cooperative computation promptly; Seek afterwards is refused", async () => {
  const t = tracked(PI);
  const pi = CracktroSim.create({ name: "cancel", worker: t.worker, config: { batch: 50_000_000 } });
  await pi.ready;
  await pi.start();
  await sleep(50);
  const t0 = performance.now();
  const r = await pi.cancel("leaving", { timeout: 1000 });
  assert.ok(performance.now() - t0 < 500, "a yielding step observes cancellation within a slice");
  assert.equal(r.status, "CANCELLED");
  await assert.rejects(pi.seek({ step: 0 }), (/** @type {any} */ e) => e.codeName === "FAILED_PRECONDITION");
  await pi.close();
  assert.equal(pi.stats().terminated, "disposed");
  await allExited(t.spawned);
});

test("Start advances a fixed-step clock at speed 1 even when dt is longer than one tick", async () => {
  const sim = CracktroSim.create({ name: "slowclock", worker: nodeWorker((/** @type {any} */ Sim) => Sim.simulator({
    service: "test.v1.Tick", model: "fixed-step", dt: 0.1, speed: 1, types: { S: { n: [1, "uint32"] } }, state: "S",
    init: () => ({ n: 0 }), step(/** @type {any} */ s) { s.n++; }, publicState: (/** @type {any} */ s) => s,
  })) });
  await sim.ready;
  try {
    await sim.start();
    await until(() => (sim.latest()?.position.step ?? 0) >= 2, 2000);
  } finally { await sim.close(); }
});

test("an unresponsive worker is terminated after the bounded close deadline", async () => {
  const t = tracked((/** @type {any} */ Sim) => Sim.simulator({
    service: "test.v1.Spin", types: { S: {} }, state: "S", speed: 1000,
    init: () => ({}),
    step() { const end = Date.now() + 60_000; while (Date.now() < end); },
    publicState: () => ({}),
  }));
  const sim = CracktroSim.create({ name: "spin", worker: t.worker, closeTimeout: 100 });
  await sim.ready;
  sim.start().catch(() => {});
  await sleep(50);
  const t0 = performance.now();
  await sim.close();
  assert.ok(performance.now() - t0 < 400);
  assert.equal(sim.stats().terminated, "forced");
  assert.equal(sim.status, "DISPOSED");
  await allExited(t.spawned);
  await assert.rejects(sim.step(), (/** @type {any} */ e) => e.codeName === "FAILED_PRECONDITION");
});

test("deadlines and structured errors propagate to the caller", async () => {
  const sim = CracktroSim.create({
    name: "errors",
    worker: nodeWorker((/** @type {any} */ Sim) => Sim.simulator({
      service: "test.v1.Errors", types: { S: {}, Empty: {}, Wait: { ms: [1, "uint32"] } }, state: "S",
      init: () => ({}), step() {}, publicState: () => ({}),
      commands: {
        Refuse: { request: "Empty", response: "Empty", handle() { throw new Sim.SimError(Sim.Code.FAILED_PRECONDITION, "not now", { why: "test" }); } },
        Crash: { request: "Empty", response: "Empty", handle() { throw new TypeError("boom"); } },
        Slow: {
          request: "Wait", response: "Empty",
          async handle(_s, req, ctx) {
            const end = Date.now() + req.ms;
            while (Date.now() < end) { ctx.token.throwIfCancelled(); await ctx.yield(); }
            return {};
          },
        },
        Lie: { request: "Empty", response: "Wait", handle: () => ({ ms: "soon" }) },
      },
    })),
  });
  await sim.ready;
  await assert.rejects(sim.commands.Refuse(), (/** @type {any} */ e) => e.codeName === "FAILED_PRECONDITION" && e.message === "not now");
  await assert.rejects(sim.commands.Crash(), (/** @type {any} */ e) => e.codeName === "INTERNAL" && /boom/.test(e.message));
  await assert.rejects(sim.commands.Slow({ ms: 2000 }, { timeout: 50 }), (/** @type {any} */ e) => e.codeName === "DEADLINE_EXCEEDED");
  const ac = new AbortController();
  const p = sim.commands.Slow({ ms: 2000 }, { signal: ac.signal });
  ac.abort();
  await assert.rejects(p, (/** @type {any} */ e) => e.codeName === "CANCELLED");
  await assert.rejects(sim.commands.Lie(), (/** @type {any} */ e) => e.codeName === "INVALID_ARGUMENT" || e.codeName === "INTERNAL");
  assert.deepEqual(await sim.commands.Slow({ ms: 1 }), {}, "the simulator still serves after errors");
  assert.ok(sim.stats().rpc.Refuse.errors === 1);
  await sim.close();
});

test("backpressure coalesces snapshots for a slow consumer and keeps queues bounded", async () => {
  const model = (/** @type {any} */ Sim) => Sim.simulator({
    service: "test.v1.Counter", types: { S: { n: [1, "uint32"], pad: [2, "double", "repeated"] } }, state: "S",
    publishHz: 1000, speed: 1e6,
    init: () => ({ n: 0 }), step(s) { s.n++; }, publicState: s => ({ n: s.n, pad: new Array(64).fill(s.n) }),
  });
  const fast = CracktroSim.create({ name: "coalesce", worker: nodeWorker(model) });
  const queued = CracktroSim.create({ name: "queue", worker: nodeWorker(model), delivery: { mode: "queue", window: 1, maxQueue: 4 } });
  await Promise.all([fast.ready, queued.ready]);
  // A slow consumer: block the main thread so stream credits are not returned.
  fast.subscribe(() => { const end = Date.now() + 50; while (Date.now() < end); });
  queued.subscribe(() => { const end = Date.now() + 50; while (Date.now() < end); });
  await Promise.all([fast.start(), queued.start()]);
  await sleep(600);
  const [fi, qi] = await Promise.all([fast.inspect(), queued.inspect()]);
  for (const w of [...fi.watchers, ...qi.watchers]) assert.ok(w.pending <= 4 && w.inFlight <= 2, JSON.stringify(w));
  assert.ok(fast.stats().snapshots.coalesced > 0, "intermediate snapshots are coalesced by default");
  assert.ok(qi.watchers[0].dropped > 0 || queued.stats().snapshots.dropped > 0, "the bounded queue drops instead of growing");
  const n = /** @type {any} */ (fast.latest()).state.n;
  assert.ok(n > fast.stats().snapshots.received, "the model ran ahead of delivery instead of waiting for the consumer");
  await Promise.all([fast.close(), queued.close()]);
});

test("a failing worker is isolated from the other simulators", async () => {
  const errors = /** @type {any[]} */ ([]);
  const bad = CracktroSim.create({
    name: "bad", slide: "iso", onError: e => errors.push(e),
    worker: nodeWorker((/** @type {any} */ Sim) => Sim.simulator({
      service: "test.v1.Bad", types: { S: {} }, state: "S",
      init: () => ({}), step() { setTimeout(() => { throw new Error("kaboom"); }); }, publicState: () => ({}),
    })),
  });
  const good = CracktroSim.create({ name: "good", slide: "iso", worker: nodeWorker(QUEUE), seed: 2 });
  await Promise.all([bad.ready, good.ready]);
  await bad.step().catch(() => {});
  await until(() => bad.status === "FAILED");
  assert.equal(errors[0]?.codeName, "INTERNAL");
  assert.match(errors[0]?.message, /kaboom/);
  assert.equal(bad.stats().terminated, "failed");
  await assert.rejects(bad.step(), (/** @type {any} */ e) => e.codeName === "FAILED_PRECONDITION");
  assert.equal((await good.step(3)).position.step, 3);
  await good.close();
});

test("attach: rapid navigation never leaks a worker, and leaving stops computation", async () => {
  const t = tracked(PI);
  let readyCalls = 0;
  const slide = CracktroSim.attach({ id: "nav", enter() {}, leave() {} }, {
    sims: { a: { worker: t.worker, config: { batch: 200_000 } }, b: { worker: t.worker, config: { batch: 200_000 } } },
    closeTimeout: 100,
    ready: () => { readyCalls++; },
  });
  for (let i = 0; i < 15; i++) {
    slide.enter(1);
    if (i % 3) await sleep(i);
    slide.leave(1);
  }
  slide.enter(1);
  await until(() => readyCalls > 0 && slide.sims.sims?.a.status === "RUNNING", 5000);
  const live = Object.values(/** @type {any} */ (slide.sims.sims));
  slide.leave(-1);
  await until(() => live.every((/** @type {any} */ s) => s.stats().terminated));
  await allExited(t.spawned);
  assert.equal(t.spawned.length, 32);
  assert.equal(CracktroSim.diagnostics().instances.filter((/** @type {any} */ i) => i.slide === "nav").length, 0);
});

test("closeAll releases every simulator and the registry", async () => {
  const t = tracked(QUEUE);
  for (const n of ["x", "y", "z"]) CracktroSim.create({ name: n, slide: "all", worker: t.worker });
  await CracktroSim.closeAll();
  assert.equal(CracktroSim.diagnostics().instances.length, 0);
  await allExited(t.spawned);
});
