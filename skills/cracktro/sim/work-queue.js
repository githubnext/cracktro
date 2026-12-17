/* global CracktroSim */
// Reference simulator: a discrete-event M/M/c work queue (Poisson arrivals, exponential service, c workers).
// Faithful to the textbook M/M/c model; the default parameters are illustrative, not measured from a real system.
// Exercises: discrete-event clock (peek), seeded randomness, checkpointing + backward seek, a custom RPC.
CracktroSim.simulator({
  service: "cracktro.sim.examples.v1.WorkQueue",
  model: "discrete-event",
  capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
  types: {
    Config: { arrivalRate: [1, "double"], serviceRate: [2, "double"], workers: [3, "uint32"], horizon: [4, "double"] },
    State: {
      queued: [1, "uint32"], busy: [2, "uint32"], workers: [3, "uint32"], served: [4, "uint32"],
      meanWait: [5, "double"], utilization: [6, "double"], queueHistory: [7, "uint32", "repeated"],
    },
    InjectRequest: { count: [1, "uint32"] },
    InjectResponse: { queued: [1, "uint32"] },
  },
  config: "Config",
  state: "State",

  // Data acquisition: here a pure function of the config; a model could fetch() a trace instead (the worker owns it).
  init(config, ctx) {
    const c = {
      arrivalRate: config.arrivalRate || 1.2, serviceRate: config.serviceRate || 0.5,
      workers: config.workers || 3, horizon: config.horizon || Infinity,
    };
    const q = { c, events: [], queue: [], busy: 0, served: 0, waitSum: 0, busyTime: 0, last: 0, history: [] };
    schedule(q, exp(ctx.random, c.arrivalRate), "arrive", 0);
    return q;
  },
  peek: q => (q.events.length ? q.events[0].t : null),
  step(q, ctx) {
    if (q.events[0].t > q.c.horizon) return false;
    const ev = q.events.shift();
    q.busyTime += q.busy * (ev.t - q.last);
    q.last = ev.t;
    if (ev.kind === "arrive") {
      if (!ev.injected) schedule(q, ev.t + exp(ctx.random, q.c.arrivalRate), "arrive", 0);
      if (q.busy < q.c.workers) begin(q, ev.t, ev.t, ctx);
      else q.queue.push(ev.t);
    } else {
      q.busy--;
      q.served++;
      if (q.queue.length) begin(q, q.queue.shift(), ev.t, ctx);
    }
    q.history.push(q.queue.length);
    if (q.history.length > 32) q.history.shift();
    return ev.t;
  },
  // The public state is a small projection; the event list stays internal to the worker.
  publicState: (q, at) => ({
    queued: q.queue.length, busy: q.busy, workers: q.c.workers, served: q.served,
    meanWait: q.served ? q.waitSum / q.served : 0,
    utilization: at.time > 0 ? Math.min(1, q.busyTime / (at.time * q.c.workers)) : 0,
    queueHistory: q.history,
  }),
  checkpoint: q => structuredClone(q),
  restore: data => structuredClone(data),
  commands: {
    // A scenario trigger for the slide: a burst of jobs arrives at the current logical time.
    Inject: {
      request: "InjectRequest", response: "InjectResponse",
      handle(q, req, ctx) {
        for (let i = 0; i < Math.max(1, req.count); i++) schedule(q, ctx.time, "arrive", 1);
        return { queued: q.queue.length };
      },
    },
  },
});

function exp(random, rate) { return CracktroSim.sample({ kind: "exponential", rate }, random); }
function schedule(q, t, kind, injected) {
  let i = q.events.length;
  while (i > 0 && q.events[i - 1].t > t) i--;
  q.events.splice(i, 0, { t, kind, injected });
}
function begin(q, arrivedAt, t, ctx) {
  q.busy++;
  q.waitSum += t - arrivedAt;
  schedule(q, t + exp(ctx.random, q.c.serviceRate), "done", 0);
}
