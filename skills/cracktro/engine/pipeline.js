/// <reference path="./runtime.d.ts" />
// Illustrative serial pipeline: identical jobs, periodic or burst arrivals, deterministic service, unlimited queues.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  function invalid(message) {
    throw new CracktroSim.SimError(CracktroSim.Code.INVALID_ARGUMENT, message);
  }

  function duration(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0.001 || seconds > 86400)
      invalid("durations must be between 0.001 and 86400 seconds");
    return Math.round(seconds * 1e6);
  }

  function capacity(workers) {
    if (workers > 1024) invalid("at most 1024 workers per stage");
    return workers;
  }

  function init({ stages, arrivalInterval }) {
    if (!stages.length || stages.length > 32) invalid("declare 1 to 32 stages");
    const names = new Set();
    const interval = arrivalInterval === undefined ? Infinity : duration(arrivalInterval);
    return {
      interval, nextArrival: interval, arrived: 0,
      stages: stages.map(({ name, workers = 1, serviceTime }) => {
        if (!name.trim() || names.has(name)) invalid("stage names must be nonempty and unique");
        names.add(name);
        return { name, workers: capacity(workers), duration: duration(serviceTime), queued: 0, ends: [], completed: 0 };
      }),
    };
  }

  // A faster service setting can let new jobs finish before older ones.
  function dispatch(stage, now) {
    const starts = Math.min(stage.queued, stage.workers - stage.ends.length);
    if (starts <= 0) return;
    const end = now + stage.duration;
    let i = stage.ends.length;
    while (i && stage.ends[i - 1] > end) i--;
    stage.ends.splice(i, 0, ...Array(starts).fill(end));
    stage.queued -= starts;
  }

  function namedStage(p, name) {
    const stage = p.stages.find(s => s.name === name);
    if (!stage) invalid(`unknown stage: ${name}`);
    return stage;
  }

  // Integer microseconds keep simultaneous transfers in the same step.
  function nextEvent(p) {
    let next = p.nextArrival;
    for (const stage of p.stages) if (stage.ends.length) next = Math.min(next, stage.ends[0]);
    return next;
  }

  function step(p) {
    const now = nextEvent(p);
    let incoming = 0;
    if (now === p.nextArrival) {
      p.nextArrival += p.interval;
      p.arrived++;
      incoming = 1;
    }
    for (const stage of p.stages) {
      stage.queued += incoming;
      incoming = 0;
      while (stage.ends[incoming] === now) incoming++;
      if (incoming) stage.ends.splice(0, incoming);
      stage.completed += incoming;
      dispatch(stage, now);
    }
    return now / 1e6;
  }

  function publicState(p) {
    return {
      arrived: p.arrived, completed: p.stages.at(-1).completed,
      stages: p.stages.map(({ name, workers, queued, ends, completed }) =>
        ({ name, workers, queued, busy: ends.length, completed })),
    };
  }

  CracktroSim.simulator({
    service: "cracktro.sim.v1.Pipeline", model: "discrete-event",
    capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
    types: {
      Config: { stages: [1, "Stage", "repeated"], arrivalInterval: [2, "double", "optional"] },
      Stage: { name: [1, "string"], serviceTime: [2, "double"], workers: [3, "uint32", "optional"] },
      State: { arrived: [1, "uint64"], completed: [2, "uint64"], stages: [3, "StageState", "repeated"] },
      StageState: {
        name: [1, "string"], workers: [2, "uint32"], queued: [3, "uint64"],
        busy: [4, "uint32"], completed: [5, "uint64"],
      },
      InjectRequest: { count: [1, "uint32"] },
      WorkersRequest: { name: [1, "string"], workers: [2, "uint32", "optional"] },
      TimingRequest: {
        arrivalInterval: [1, "double", "optional"], name: [2, "string", "optional"],
        serviceTime: [3, "double", "optional"],
      },
    },
    config: "Config", state: "State", init, step, publicState,
    peek: p => nextEvent(p) / 1e6,
    checkpoint: p => structuredClone(p), restore: data => structuredClone(data),
    commands: {
      Inject: {
        request: "InjectRequest", response: "State",
        handle(p, { count }, ctx) {
          if (!count) invalid("count must be positive");
          p.arrived += count;
          p.stages[0].queued += count;
          dispatch(p.stages[0], Math.round(ctx.time * 1e6));
          return publicState(p);
        },
      },
      SetWorkers: {
        request: "WorkersRequest", response: "State",
        handle(p, { name, workers }, ctx) {
          const stage = namedStage(p, name);
          if (workers === undefined) invalid("workers is required");
          stage.workers = capacity(workers);
          dispatch(stage, Math.round(ctx.time * 1e6));
          return publicState(p);
        },
      },
      SetTiming: {
        request: "TimingRequest", response: "State",
        handle(p, { arrivalInterval, name, serviceTime }, ctx) {
          if (arrivalInterval !== undefined) {
            if (name !== undefined || serviceTime !== undefined) invalid("set either arrivalInterval or stage timing");
            p.interval = duration(arrivalInterval);
            p.nextArrival = Math.round(ctx.time * 1e6) + p.interval;
          } else {
            namedStage(p, name).duration = duration(serviceTime);
          }
          return publicState(p);
        },
      },
    },
  });
})();
