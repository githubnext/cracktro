/// <reference path="./runtime.d.ts" />
// Illustrative serial pipeline (identical jobs, unlimited queues) or opt-in bounded workflow graph.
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

  function init({ stages, arrivalInterval, graph }, ctx) {
    if (graph) {
      if (stages.length || arrivalInterval !== undefined) invalid("graph replaces stages and arrivalInterval");
      return initGraph(graph, ctx);
    }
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
    for (const stage of p.stages) if (stage.ends.length)
      next = Math.min(next, p.entry ? stage.ends[0].time : stage.ends[0]);
    return next;
  }

  function step(p, ctx) {
    const now = nextEvent(p);
    if (p.entry) return graphStep(p, now, ctx);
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

  function publicState(p, at) {
    if (p.entry) return graphState(p, at.time);
    return {
      arrived: p.arrived, completed: p.stages.at(-1).completed,
      stages: p.stages.map(({ name, workers, queued, ends, completed }) =>
        ({ name, workers, queued, busy: ends.length, completed })),
    };
  }

  // A job can have at most eight live branches. Checkpoints clone the whole object graph,
  // preserving shared job identity at forks and links to stages (including retry edges).
  const MAX_JOBS = 1024;

  function timing(spec) {
    if (!spec) invalid("missing service distribution");
    CracktroSim.validateDistribution(spec);
    switch (spec.kind) {
      case "constant": duration(spec.value); break;
      case "uniform": case "triangular": duration(spec.min); duration(spec.max); break;
      case "exponential": case "lognormal": break;
      default: invalid("timings require a positive distribution");
    }
    return spec;
  }

  // Clip the tails of unbounded distributions; strictly positive delays rule out zero-time loops.
  function delay(spec, ctx) {
    return duration(Math.min(86400, Math.max(0.001, CracktroSim.sample(spec, ctx.random))));
  }

  function initGraph({ nodes, entry, arrival }, ctx) {
    if (!nodes.length || nodes.length > 32) invalid("declare 1 to 32 nodes");
    const names = new Map();
    const stages = nodes.map(({ name, service, workers = 1, capacity: limit = MAX_JOBS, routing = "roundRobin" }) => {
      if (!name.trim() || name.length > 128 || names.has(name)) invalid("use unique nonempty node names up to 128 characters");
      if (!limit || limit > MAX_JOBS) invalid(`capacity must be 1 to ${MAX_JOBS}`);
      if (!["roundRobin", "shortest", "random", "all"].includes(routing)) invalid(`invalid routing at ${name}`);
      const stage = {
        name, workers: capacity(workers), service: timing(service), limit, routing, cursor: 0,
        queue: [], ends: [], blocked: [], completed: 0, starts: 0, wait: 0, occupied: 0, available: 0,
      };
      names.set(name, stage);
      return stage;
    });
    function lookup(name) {
      if (!names.has(name)) invalid(`unknown node: ${name}`);
      return names.get(name);
    }
    for (const { name, next, join, retry } of nodes) {
      const stage = lookup(name);
      if (next.length > 8 || new Set(next).size !== next.length) invalid(`${name}: use up to 8 distinct successors`);
      stage.next = next.map(lookup);
      if (stage.routing === "all") {
        if (next.length < 2 || next.includes(join)) invalid(`${name}: fork needs separate branches before join`);
        stage.join = lookup(join);
      } else if (join !== undefined) invalid(`${name}: only 'all' can specify join`);
      if (retry) {
        if (!(retry.p >= 0 && retry.p <= 1) || !retry.limit || retry.limit > 32)
          invalid(`${name}: retry requires probability in [0,1] and limit in [1,32]`);
        stage.retry = { ...retry, to: lookup(retry.to) };
      }
    }

    // Every forward path out of a fork must hit its barrier. No nested forks or retries
    // inside an open fork: a failed branch must never strand siblings at the barrier.
    const order = [], visiting = new Set(), context = new Map();
    function visit(stage, barrier) {
      if (stage === barrier) barrier = undefined;
      if (visiting.has(stage)) invalid("use retry for cycles");
      if (context.has(stage)) {
        if (context.get(stage) !== barrier) invalid(`ambiguous fork at ${stage.name}`);
        return;
      }
      if (barrier && (stage.join || stage.retry || !stage.next.length))
        invalid(`all branches must reach ${barrier.name} before another fork, retry or exit`);
      context.set(stage, barrier);
      visiting.add(stage);
      for (const target of stage.next) visit(target, stage.join ?? barrier);
      visiting.delete(stage);
      order.push(stage);
    }
    visit(lookup(entry), undefined);
    if (order.length !== stages.length) invalid("every node must be reachable from entry by forward edges");
    for (const stage of order) if (stage.retry && context.get(stage.retry.to)) invalid("cannot retry inside a fork");
    return {
      stages, order, entry: lookup(entry), arrival, nextArrival: arrival ? delay(timing(arrival), ctx) : Infinity,
      arrived: 0, completed: 0, rejected: 0, failed: 0, retries: 0, pending: [], latency: 0, last: 0,
    };
  }

  const busy = s => s.ends.length + s.blocked.length;
  const depth = s => busy(s) + s.queue.length;
  const room = s => depth(s) < s.limit;

  function enqueue(stage, job, now) {
    const queue = stage.queue;
    let i = queue.length;
    while (i && queue[i - 1].job.priority < job.priority) i--;
    queue.splice(i, 0, { job, now });
  }

  function arrive(p, count, priority, now) {
    const live = p.arrived - p.completed - p.failed - p.rejected;
    const admitted = Math.min(count, MAX_JOBS - live, p.entry.limit - depth(p.entry));
    p.arrived += count;
    p.rejected += count - admitted;
    for (let i = 0; i < admitted; i++) enqueue(p.entry, { born: now, priority, attempts: new Map() }, now);
  }

  // As in sim/work-queue.js, schedule service when a worker starts, with stable
  // insertion for equal deadlines. Each stage owns its own bounded event list.
  function startJobs(s, now, ctx) {
    while (s.queue.length && busy(s) < s.workers) {
      const item = s.queue.shift();
      s.wait += now - item.now;
      s.starts++;
      const time = now + delay(s.service, ctx);
      let i = s.ends.length;
      while (i && s.ends[i - 1].time > time) i--;
      s.ends.splice(i, 0, { time, job: item.job });
    }
  }

  function route(stage, job, ctx) {
    const next = stage.next;
    switch (stage.routing) {
      case "all":
        job.join = stage.join;
        job.remaining = next.length;
        return next;
      case "random": return [next[Math.floor(ctx.random() * next.length)]];
      case "shortest":
        return [next.reduce((a, b) => {
          if (room(a) !== room(b)) return room(a) ? a : b;
          return depth(b) < depth(a) ? b : a;
        })];
      default: return [next[stage.cursor++ % next.length]];
    }
  }

  // Backpressure holds a worker after service until the chosen destination has room.
  // Fan-out reserves all branches atomically; only the last sibling enters the join.
  function transfer({ targets, job }, now) {
    if (!targets.every(room)) return false;
    for (const target of targets) enqueue(target, job, now);
    return true;
  }

  function finish(p, stage, job, now, ctx) {
    stage.completed++;
    const retry = stage.retry;
    if (retry && ctx.random() < retry.p) {
      const attempts = job.attempts.get(stage) ?? 0;
      if (attempts === retry.limit) p.failed++;
      else {
        job.attempts.set(stage, attempts + 1);
        p.retries++;
        p.pending.push({ job, targets: [retry.to] });
      }
    } else if (!stage.next.length) {
      p.completed++;
      p.latency += now - job.born;
    } else {
      const targets = route(stage, job, ctx);
      if (targets[0] === job.join) {
        if (--job.remaining) return;
        job.join = undefined;
      }
      const move = { targets, job };
      if (!transfer(move, now)) stage.blocked.push(move);
    }
  }

  // Count blocked workers as occupied; a reduction never preempts work. Include
  // retiring workers in the denominator while they still hold a job.
  function account(p, now) {
    for (const s of p.stages) {
      s.occupied += (now - p.last) * busy(s);
      s.available += (now - p.last) * Math.max(s.workers, busy(s));
    }
    p.last = now;
  }

  function graphStep(p, now, ctx) {
    account(p, now);
    // Downstream first, so a freed slot can propagate back through the DAG in one pass.
    for (const stage of p.order) {
      if (stage.blocked.length) stage.blocked = stage.blocked.filter(move => !transfer(move, now));
      while (stage.ends[0]?.time === now) finish(p, stage, stage.ends.shift().job, now, ctx);
    }
    // Retries wait outside the graph (but count towards MAX_JOBS), breaking hold-and-wait cycles.
    if (p.pending.length) p.pending = p.pending.filter(move => !transfer(move, now));
    if (now === p.nextArrival) {
      arrive(p, 1, 0, now);
      p.nextArrival += delay(p.arrival, ctx);
    }
    for (const stage of p.stages) startJobs(stage, now, ctx);
    return now / 1e6;
  }

  function graphState(p, time) {
    const elapsed = Math.round(time * 1e6) - p.last;
    return {
      arrived: p.arrived, completed: p.completed, rejected: p.rejected, failed: p.failed,
      retries: p.retries, pendingRetries: p.pending.length,
      throughput: time ? p.completed / time : 0, meanLatency: p.completed ? p.latency / p.completed / 1e6 : 0,
      stages: p.stages.map(s => {
        const available = s.available + elapsed * Math.max(s.workers, busy(s));
        return {
          name: s.name, workers: s.workers, queued: s.queue.length, busy: busy(s), completed: s.completed,
          blocked: s.blocked.length, utilization: available ? (s.occupied + elapsed * busy(s)) / available : 0,
          meanWait: s.starts ? s.wait / s.starts / 1e6 : 0,
        };
      }),
    };
  }

  CracktroSim.simulator({
    service: "cracktro.sim.v1.Pipeline", model: "discrete-event",
    capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
    types: {
      Config: { stages: [1, "Stage", "repeated"], arrivalInterval: [2, "double", "optional"], graph: [3, "Graph"] },
      Stage: { name: [1, "string"], serviceTime: [2, "double"], workers: [3, "uint32", "optional"] },
      Distribution: CracktroSim.distributionType,
      Graph: { entry: [1, "string"], nodes: [2, "Node", "repeated"], arrival: [3, "Distribution"] },
      Node: {
        name: [1, "string"], service: [2, "Distribution"], workers: [3, "uint32", "optional"],
        capacity: [4, "uint32", "optional"], next: [5, "string", "repeated"],
        routing: [6, "string", "optional"], join: [7, "string", "optional"], retry: [8, "Retry"],
      },
      Retry: { to: [1, "string"], p: [2, "double", "optional"], limit: [3, "uint32"] },
      State: {
        arrived: [1, "uint64"], completed: [2, "uint64"], stages: [3, "StageState", "repeated"],
        rejected: [4, "uint64", "optional"], failed: [5, "uint64", "optional"],
        retries: [6, "uint64", "optional"], pendingRetries: [7, "uint32", "optional"],
        throughput: [8, "double", "optional"], meanLatency: [9, "double", "optional"],
      },
      StageState: {
        name: [1, "string"], workers: [2, "uint32"], queued: [3, "uint64"],
        busy: [4, "uint32"], completed: [5, "uint64"],
        blocked: [6, "uint32", "optional"], utilization: [7, "double", "optional"], meanWait: [8, "double", "optional"],
      },
      InjectRequest: { count: [1, "uint32"], priority: [2, "int32", "optional"] },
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
        handle(p, { count, priority }, ctx) {
          if (!count) invalid("count must be positive");
          if (p.entry) {
            if (count > MAX_JOBS) invalid(`inject at most ${MAX_JOBS} jobs`);
            const now = Math.round(ctx.time * 1e6);
            account(p, now);
            arrive(p, count, priority ?? 0, now);
            startJobs(p.entry, now, ctx);
            return publicState(p, ctx);
          }
          if (priority !== undefined) invalid("priority requires graph");
          p.arrived += count;
          p.stages[0].queued += count;
          dispatch(p.stages[0], Math.round(ctx.time * 1e6));
          return publicState(p, ctx);
        },
      },
      SetWorkers: {
        request: "WorkersRequest", response: "State",
        handle(p, { name, workers }, ctx) {
          const stage = namedStage(p, name);
          if (workers === undefined) invalid("workers is required");
          const now = Math.round(ctx.time * 1e6);
          capacity(workers);
          if (p.entry) account(p, now);
          stage.workers = workers;
          if (p.entry) startJobs(stage, now, ctx);
          else dispatch(stage, now);
          return publicState(p, ctx);
        },
      },
      SetTiming: {
        request: "TimingRequest", response: "State",
        handle(p, { arrivalInterval, name, serviceTime }, ctx) {
          if (arrivalInterval !== undefined) {
            if (name !== undefined || serviceTime !== undefined) invalid("set either arrivalInterval or stage timing");
            const interval = duration(arrivalInterval);
            if (p.entry) p.arrival = { kind: "constant", value: arrivalInterval };
            else p.interval = interval;
            p.nextArrival = Math.round(ctx.time * 1e6) + interval;
          } else {
            const stage = namedStage(p, name);
            const interval = duration(serviceTime);
            if (p.entry) stage.service = { kind: "constant", value: serviceTime };
            else stage.duration = interval;
          }
          return publicState(p, ctx);
        },
      },
    },
  });
})();
