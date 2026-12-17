/// <reference path="./runtime.d.ts" />
// Illustrative continuous stocks with explicit Euler integration. One logical tick advances
// interval model units. Choose consistent units and a small interval relative to the fastest
// feedback: no adaptive stepping, unit checking or guarantee of numerical stability.
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const invalid = message => { throw new CracktroSim.SimError(CracktroSim.Code.INVALID_ARGUMENT, message); };
  function finite(x, name) {
    if (!Number.isFinite(x)) invalid(`${name} must be finite`);
    return x;
  }

  const operators = new Map([
    ["add", (x, y) => x + y], ["sub", (x, y) => x - y],
    ["mul", (x, y) => x * y], ["div", (x, y) => x / y],
    ["min", Math.min], ["max", Math.max],
  ]);

  // Resolve names once. An auxiliary can only read stocks, time and earlier auxiliaries:
  // feedback must pass through a stock, never an instantaneous algebraic cycle.
  function init({ interval = 1, historyLimit = 32, stocks = [], auxiliaries = [], flows = [] }) {
    if (finite(interval, "interval") <= 0) invalid("interval must be positive");
    if (historyLimit < 1 || historyLimit > 128) invalid("historyLimit must be 1–128");
    if (!stocks.length || stocks.length > 16 || !flows.length || flows.length > 16 || auxiliaries.length > 16)
      invalid("declare 1–16 stocks, 1–16 flows and at most 16 auxiliaries");
    const names = new Set(["time"]), stockIndex = new Map(), auxIndex = new Map();
    function claim(name) {
      if (!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(name) || names.has(name))
        invalid("names must be unique identifiers of 1–32 characters; time is reserved");
      names.add(name);
    }
    const initial = stocks.map(({ name, initial, capacity }, i) => {
      claim(name);
      stockIndex.set(name, i);
      if (finite(initial, name) < 0 || (capacity !== undefined && finite(capacity, name) < initial))
        invalid(`${name}: require 0 ≤ initial ≤ capacity`);
      return initial;
    });
    let keep = historyLimit, nodes = 0;
    function compile(expr, name, depth = 1) {
      if (!expr || depth > 12) invalid(`${name}: expected an expression of depth ≤ 12`);
      if (++nodes > 1024) invalid("use at most 1024 expression nodes across all equations and rates");
      const { value, ref, lag, op, args } = expr;
      if ([value, ref, op].filter(x => x !== undefined).length !== 1 ||
          (ref === undefined && lag !== undefined) || args.length !== (op === undefined ? 0 : 2))
        invalid(`${name}: use value, ref with optional lag, or op with two args`);
      if (value !== undefined) return { value: finite(value, name) };
      if (ref !== undefined) {
        if (lag !== undefined) {
          if (!stockIndex.has(ref) || lag < 1 || lag > 256) invalid(`${name}: lag must be 1–256 ticks on a stock`);
          keep = Math.max(keep, lag);
        }
        if (stockIndex.has(ref)) return { stock: stockIndex.get(ref), lag };
        if (auxIndex.has(ref)) return { aux: auxIndex.get(ref) };
        if (ref === "time") return { time: true };
        invalid(`${name}: unknown or forward reference ${ref}`);
      }
      if (!operators.has(op)) invalid(`${name}: unknown operator ${op}`);
      return { op, left: compile(args[0], name, depth + 1), right: compile(args[1], name, depth + 1) };
    }
    const equations = auxiliaries.map(({ name, equation }, i) => {
      claim(name);
      const expr = compile(equation, name);
      auxIndex.set(name, i);
      return { name, expr };
    });
    function endpoint(ref) {
      if (ref !== undefined && !stockIndex.has(ref)) invalid(`unknown stock ${ref}`);
      return stockIndex.get(ref);
    }
    const pipes = flows.map(({ name, from, to, rate }) => {
      claim(name);
      if (from === to) invalid(`${name}: provide at least one endpoint and use distinct stocks`);
      return { name, from: endpoint(from), to: endpoint(to), expr: compile(rate, name) };
    });
    const s = { interval, historyLimit, keep, stocks, initial, equations, pipes, samples: [] };
    sample(s, initial, 0);
    return s;
  }

  function sample(s, stocks, time) {
    const auxiliaries = [];
    function read(e) {
      if (e.value !== undefined) return e.value;
      if (e.time) return time;
      if (e.aux !== undefined) return auxiliaries[e.aux];
      if (e.stock !== undefined) {
        // Before t=0 the initial levels are held constant, independent of the display window.
        const source = e.lag ? s.samples.at(-e.lag)?.stocks ?? s.initial : stocks;
        return source[e.stock];
      }
      return finite(operators.get(e.op)(read(e.left), read(e.right)), e.op);
    }
    for (const { expr } of s.equations) auxiliaries.push(read(expr));

    // Reserve from the OLD levels and headroom, not from concurrent arrivals/departures.
    // The smaller endpoint fraction wins; unused reservations are not redistributed.
    const outgoing = stocks.map(() => 0), incoming = stocks.map(() => 0);
    const rates = s.pipes.map(({ name, from, to, expr }) => {
      const rate = read(expr);
      if (rate < 0) invalid(`${name}: rates must be nonnegative`);
      const amount = finite(rate * s.interval, name);
      if (from !== undefined) outgoing[from] = finite(outgoing[from] + amount, name);
      if (to !== undefined) incoming[to] = finite(incoming[to] + amount, name);
      return rate;
    });
    // Each published flow is the effective rate over the upcoming interval.
    const flows = s.pipes.map(({ from, to }, i) => {
      let scale = 1;
      if (from !== undefined && outgoing[from] > stocks[from]) scale = stocks[from] / outgoing[from];
      if (to !== undefined) {
        const space = (s.stocks[to].capacity ?? Infinity) - stocks[to];
        if (incoming[to] > space) scale = Math.min(scale, space / incoming[to]);
      }
      return rates[i] * scale;
    });
    s.samples.push({ time, stocks, auxiliaries, flows });
    if (s.samples.length > s.keep) s.samples.shift();
  }

  function step(s, ctx) {
    const { stocks, flows } = s.samples.at(-1);
    const delta = stocks.map(() => 0);
    s.pipes.forEach(({ from, to }, i) => {
      const amount = flows[i] * s.interval;
      if (from !== undefined) delta[from] -= amount;
      if (to !== undefined) delta[to] += amount;
    });
    // A single amount leaves and enters an internal link; clamp only for roundoff.
    const next = stocks.map((x, i) =>
      Math.max(0, Math.min(s.stocks[i].capacity ?? Infinity, finite(x + delta[i], s.stocks[i].name))));
    sample(s, next, finite((ctx.step + 1) * s.interval, "time"));
  }

  function publicState(s) {
    const { time, stocks, auxiliaries, flows } = s.samples.at(-1);
    const named = (specs, xs) => specs.map(({ name }, i) => ({ name, value: xs[i] }));
    return {
      time, stocks: named(s.stocks, stocks), auxiliaries: named(s.equations, auxiliaries),
      flows: named(s.pipes, flows), history: s.samples.slice(-s.historyLimit),
    };
  }

  CracktroSim.simulator({
    service: "cracktro.sim.v1.Dynamics", model: "fixed-step", dt: 1,
    capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
    types: {
      Config: {
        interval: [1, "double", "optional"], historyLimit: [2, "uint32", "optional"],
        stocks: [3, "Stock", "repeated"], auxiliaries: [4, "Auxiliary", "repeated"], flows: [5, "Flow", "repeated"],
      },
      Stock: { name: [1, "string"], initial: [2, "double", "optional"], capacity: [3, "double", "optional"] },
      Auxiliary: { name: [1, "string"], equation: [2, "Expression"] },
      Flow: { name: [1, "string"], from: [2, "string", "optional"], to: [3, "string", "optional"], rate: [4, "Expression"] },
      Expression: {
        value: [1, "double", "optional"], ref: [2, "string", "optional"], lag: [3, "uint32", "optional"],
        op: [4, "string", "optional"], args: [5, "Expression", "repeated"],
      },
      State: {
        time: [1, "double"], stocks: [2, "Metric", "repeated"], auxiliaries: [3, "Metric", "repeated"],
        flows: [4, "Metric", "repeated"], history: [5, "Sample", "repeated"],
      },
      Metric: { name: [1, "string"], value: [2, "double"] },
      Sample: {
        time: [1, "double"], stocks: [2, "double", "repeated"],
        auxiliaries: [3, "double", "repeated"], flows: [4, "double", "repeated"],
      },
    },
    config: "Config", state: "State", init, step, publicState,
    checkpoint: s => structuredClone(s), restore: data => structuredClone(data), maxCheckpoints: 8,
  });
})();
