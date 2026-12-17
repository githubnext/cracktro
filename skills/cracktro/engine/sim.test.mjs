import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { CracktroSim, nodeWorker } from "../sim.mjs";

const here = (/** @type {string} */ p) => fileURLToPath(new URL(p, import.meta.url));
const QUEUE = here("../sim/work-queue.js"), HANDSHAKE = here("../sim/handshake.js"), PI = here("../sim/monte-carlo.js");
const fixture = (/** @type {string} */ name) => here(`../sim/fixtures/${name}.js`);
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

test("simulators run only from model files: function models, foreign URLs and code frames are refused", () => {
  const invalid = (/** @type {any} */ e) => e.codeName === "INVALID_ARGUMENT";
  assert.throws(() => CracktroSim.create({ name: "inline", model: () => {} }), invalid);
  assert.throws(() => nodeWorker(/** @type {any} */ (() => {})), /inline function models are refused/);
  assert.throws(() => nodeWorker("sim/work-queue.mjs"), /needs a \.js file/);
  const { modelFile, workerBoot } = CracktroSim._internal;
  const base = "https://deck.example/engine/sim.js";
  assert.equal(modelFile("../deck/queue.js?v=2", base), "https://deck.example/deck/queue.js?v=2");
  for (const bad of ["https://evil.example/q.js", "data:text/javascript,1", "blob:https://deck.example/1", "../deck/q.html", "javascript:1"])
    assert.throws(() => modelFile(bad, base), invalid, bad);
  // The worker side imports nothing until its first frame names a same-origin .js file.
  const boot = (/** @type {any} */ data) => {
    const posted = /** @type {string[]} */ ([]), imported = /** @type {string[]} */ ([]);
    /** @type {any} */
    let on = null;
    workerBoot({
      location: { href: base }, postMessage: (/** @type {string} */ m) => posted.push(m), importScripts: (/** @type {string} */ f) => imported.push(f),
      addEventListener: (/** @type {string} */ _t, /** @type {any} */ fn) => { on = fn; }, removeEventListener: () => { on = null; },
    });
    on({ data });
    return { posted, imported, listening: !!on };
  };
  const frame = (/** @type {any} */ m) => JSON.stringify({ cs: 1, ...m });
  assert.deepEqual(boot(frame({ k: "load", file: "https://deck.example/sim/q.js" })), { posted: [], imported: ["https://deck.example/sim/q.js"], listening: false });
  for (const data of [frame({ k: "load", file: "https://evil.example/q.js" }), frame({ k: "call", id: 1 }), "importScripts('x.js')"]) {
    const r = boot(data);
    assert.deepEqual(r.imported, [], data);
    assert.match(r.posted[0], /"k":"fatal"/);
  }
});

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
const INPUTS = fixture("inputs");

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
  const sim = CracktroSim.create({ name: "slowclock", worker: nodeWorker(fixture("tick")) });
  await sim.ready;
  try {
    await sim.start();
    await until(() => (sim.latest()?.position.step ?? 0) >= 2, 2000);
  } finally { await sim.close(); }
});

test("an unresponsive worker is terminated after the bounded close deadline", async () => {
  const t = tracked(fixture("spin"));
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
    worker: nodeWorker(fixture("errors")),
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
  const model = fixture("counter");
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
    worker: nodeWorker(fixture("kaboom")),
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

test("sync: 100 Hz PDE and 60 Hz physics pair at 20 Hz, including rewind and replay", async t => {
  const frames = [];
  const { sims: group } = CracktroSim.attach({ id: "mixed" }, {
    sync: true, autostart: false,
    sims: {
      road: { worker: nodeWorker(here("pde1d.js")), seed: 7, config: { cells: 100, traffic: { ramps: [0.2] } } },
      motion: { worker: nodeWorker(here("physics2d.js")), config: { bodies: [{ x: 1, vx: 2 }] } },
    },
    ready(_, slide, clock) {
      assert.equal(clock, slide.sims.clock);
      clock.onFrame(({ road, motion }, position) => frames.push([position.step, road.position.step, motion.position.step]));
    },
  });
  t.after(() => group.close());
  await group.open();
  const { clock, sims: { road, motion } } = group;
  assert.equal(clock.hz, 20);
  assert.equal(clock.running, false);
  await assert.rejects(road.start(), { codeName: "FAILED_PRECONDITION" });
  await assert.rejects(motion.seek({ step: 60 }), { codeName: "FAILED_PRECONDITION" });
  await assert.rejects(clock.seek(0.5), { codeName: "INVALID_ARGUMENT" });
  await clock.step(20);
  assert.deepEqual(clock.position, { step: 20, time: 1 });
  await until(() => frames.at(-1)?.[0] === 20);
  const states = () => [road.latest().state, motion.latest().state];
  const first = states();
  await clock.seek(5);
  assert.deepEqual([road.position.step, motion.position.step], [25, 15]);
  await clock.seek(20);
  assert.deepEqual(states(), first);
  for (const [k, a, b] of frames) assert.deepEqual([a, b], [5 * k, 3 * k]);
});

// Hold only the step-one stream message. The real worker still returns its Seek reply.
function delayedTick() {
  const held = Promise.withResolvers();
  const worker = () => {
    const w = nodeWorker(fixture("tick"))();
    const add = w.addEventListener, remove = w.removeEventListener;
    let delayed;
    w.addEventListener = (type, fn) => {
      if (type !== "message") return add(type, fn);
      delayed = e => {
        const { p } = JSON.parse(e.data);
        if (p?.sequence && p.position.step === "1") held.resolve(() => fn(e));
        else fn(e);
      };
      add(type, delayed);
    };
    w.removeEventListener = (type, fn) => remove(type, type === "message" ? delayed : fn);
    return w;
  };
  return { worker, held: held.promise };
}

test("sync: a delayed WatchState holds the shared frame, member onFrame and bind until both snapshots arrive", async t => {
  const slow = delayedTick();
  const { sims: group } = CracktroSim.attach({ id: "barrier" }, {
    sync: true, autostart: false, sims: { a: { worker: nodeWorker(fixture("tick")) }, b: { worker: slow.worker } },
  });
  t.after(() => group.close());
  await group.open();
  const { clock, sims: { a } } = group;
  const output = {}, frames = [], member = [];
  a.bind(output, "n");
  a.onFrame(s => member.push(s.position.step));
  clock.onFrame(({ a, b }) => frames.push([a.position.step, b.position.step]));
  await until(() => frames.length);
  const moving = clock.step();
  const release = await slow.held;
  await until(() => a.position.step === 1);
  await sleep(35);
  assert.deepEqual(frames, [[0, 0]]);
  assert.deepEqual(member, [0]);
  assert.equal(output.textContent, "0");
  assert.equal(clock.position.step, 0);
  await assert.rejects(clock.step(), { codeName: "FAILED_PRECONDITION" });
  release();
  await moving;
  await until(() => frames.length === 2);
  assert.deepEqual(frames[1], [1, 1]);
  assert.deepEqual(member, [0, 1]);
  assert.equal(output.textContent, "1");
  await assert.rejects(clock.seek(0), /backward seek/);
  assert.equal(clock.position.step, 1);
});

test("sync: a missing snapshot faults the group once and releases both workers", async t => {
  const errors = [];
  const { sims: group } = CracktroSim.attach({ id: "missing" }, {
    sync: true, autostart: false, onError: e => errors.push(e),
    sims: { a: { worker: nodeWorker(fixture("tick")), timeout: 200 }, b: { worker: delayedTick().worker, timeout: 200 } },
  });
  t.after(() => group.close());
  await group.open();
  const { clock, sims: { a, b } } = group;
  await assert.rejects(clock.step(), { codeName: "DEADLINE_EXCEEDED", message: /missing synchronized snapshots/ });
  assert.equal(clock.position.step, 0);
  assert.deepEqual(errors.map(e => e.codeName), ["DEADLINE_EXCEEDED"]);
  await until(() => a.closed && b.closed);
  assert.equal(group.clock, null);
});

test("sync: leaving during a step cancels the barrier and a late frame cannot affect the next visit", async t => {
  const slow = delayedTick(), errors = [];
  const { sims: group } = CracktroSim.attach({ id: "revisit" }, {
    sync: true, autostart: false, onError: e => errors.push(e),
    sims: { a: { worker: nodeWorker(fixture("tick")) }, b: { worker: slow.worker } },
  });
  t.after(() => group.close());
  await group.open();
  const { clock, sims: { a, b } } = group;
  const stopped = assert.rejects(clock.step(), { codeName: "CANCELLED" });
  const release = await slow.held;
  await a.close();
  await stopped;
  assert.ok(a.closed && b.closed);
  await group.open();
  release();
  assert.notEqual(group.clock, clock);
  assert.equal(group.clock.position.step, 0);
  await group.clock.step(2);
  assert.equal(group.clock.position.step, 2);
  assert.deepEqual(errors, []);
});

test("sync: a member crash stops playback and closes its partner", async t => {
  const errors = [];
  const { sims: group } = CracktroSim.attach({ id: "crash" }, {
    sync: true, onError: e => errors.push(e),
    sims: { bad: { worker: nodeWorker(fixture("kaboom")) }, partner: { worker: nodeWorker(fixture("tick")) } },
  });
  t.after(() => group.close());
  await group.open();
  const { clock, sims: { partner } } = group;
  assert.equal(clock.running, true);
  await until(() => partner.closed);
  assert.equal(clock.running, false);
  assert.deepEqual(errors.map(e => e.codeName), ["INTERNAL"]);
  assert.match(errors[0].message, /kaboom/);
  assert.equal(group.sims, null);
});

test("sync: two traffic workers autostart together, pause, resume and stop on leave", async t => {
  const road = metered => ({
    worker: nodeWorker(here("pde1d.js")), seed: 15, config: { cells: 64, traffic: { ramps: [0.2], metered } },
  });
  const { sims: group } = CracktroSim.attach({ id: "roads" }, {
    sync: true, sims: { free: road(false), metered: road(true) },
  });
  t.after(() => group.close());
  await group.open();
  const { clock, sims: { free, metered } } = group;
  assert.equal(clock.hz, 100);
  const frames = [];
  clock.onFrame(({ free, metered }) => frames.push([free.position.step, metered.position.step]));
  await until(() => frames.at(-1)?.[0] >= 3);
  await clock.pause();
  const paused = clock.position;
  await sleep(40);
  assert.deepEqual(clock.position, paused);
  assert.equal(free.stats().rpc.Start, undefined);
  assert.equal(metered.stats().rpc.Start, undefined);
  assert.equal(free.latest().state.traffic.ramps[0].arrived, metered.latest().state.traffic.ramps[0].arrived);
  clock.start();
  await until(() => clock.position.step > paused.step);
  await group.close();
  const count = frames.length;
  await sleep(35);
  assert.equal(frames.length, count);
  assert.ok(frames.every(([a, b]) => a === b));
  assert.ok(free.closed && metered.closed && !clock.running && !group.clock);
});

test("sync: incompatible workers reject the whole group and release the other worker", async () => {
  const workers = tracked(QUEUE), errors = [];
  const { sims: group } = CracktroSim.attach({ id: "unsupported" }, {
    sync: true, onError: error => errors.push(error),
    sims: { tick: { worker: nodeWorker(fixture("tick")) }, queue: { worker: workers.worker, config: { workers: 1 } } },
  });
  await assert.rejects(group.open(), /queue: sync requires a fixed step/);
  assert.deepEqual(errors.map(e => e.codeName), ["INVALID_ARGUMENT"]);
  assert.equal(group.sims, null);
  await allExited(workers.spawned);
  assert.equal(CracktroSim.find("unsupported/tick"), null);
});

test("sync: initialization failure prevents ready and closes every member", async () => {
  const workers = tracked(here("pde1d.js")), errors = [];
  let ready = false;
  const { sims: group } = CracktroSim.attach({ id: "bad-init" }, {
    sync: true, onError: e => errors.push(e), ready() { ready = true; },
    sims: { a: { worker: workers.worker, config: { cells: 32, traffic: {} } }, b: { worker: workers.worker, config: { cells: 0 } } },
  });
  await assert.rejects(group.open(), { codeName: "INVALID_ARGUMENT" });
  assert.equal(ready, false);
  assert.deepEqual(errors.map(e => e.codeName), ["INVALID_ARGUMENT"]);
  assert.equal(group.clock, null);
  await allExited(workers.spawned);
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
