/// <reference path="./runtime.d.ts" />
// Illustrative cell-centered finite volumes; see simulator.md and pde1d.lean for the exact-arithmetic invariants.
// Traffic law: githubnext/the-factory-mindset@faf8bd4f0087ea8faa9b2e85ceb96537efd108d3:cracktro/deck/workers/steady-throughput.js
(() => {
  "use strict";
  const { CracktroSim } = /** @type {typeof globalThis & { CracktroSim: CracktroDeck.Sim.API }} */ (globalThis);
  const HZ = 100, DT = 1 / HZ;
  const invalid = message => { throw new CracktroSim.SimError(CracktroSim.Code.INVALID_ARGUMENT, message); };
  const finite = (x, name) => {
    if (!Number.isFinite(x)) invalid(`${name} must be finite`);
    return x;
  };
  const positive = (x, name) => {
    if (finite(x, name) <= 0) invalid(`${name} must be positive`);
    return x;
  };

  // Each field has two ghost cells. Face i separates array entries i and i+1.
  function field(n, name, initial, diffusion) {
    if (finite(diffusion, "diffusion") < 0) invalid("diffusion must be nonnegative");
    return {
      name, diffusion, u: new Float64Array(n + 2).fill(initial),
      flux: new Float64Array(n + 2), speed: new Float64Array(n + 2),
      face: new Float64Array(n + 1), inlet: 0, outlet: 0,
    };
  }

  function init({ cells: n, length = 1, boundary, fields, traffic }) {
    if (n < 2 || n > 4096) invalid("cells must be in [2, 4096]");
    const dx = positive(length / n, "cell width");
    if (traffic) {
      if (fields.length || (boundary !== undefined && boundary !== "open"))
        invalid("traffic supplies its own fields and open boundaries");
      return initTraffic(n, dx, traffic);
    }
    boundary ??= "periodic";
    if (!["periodic", "closed", "open"].includes(boundary)) invalid("unknown boundary");
    if (!fields.length || fields.length > 8) invalid("declare 1 to 8 fields or traffic");
    const names = new Set();
    let reactionRate = 0;
    const grid = fields.map(spec => {
      const { name, values, initial, left, right, reaction } = spec;
      if (!name.trim() || names.has(name)) invalid("field names must be nonempty and unique");
      names.add(name);
      if (values.length && (values.length !== n || initial !== undefined))
        invalid(`${name}: supply initial or exactly ${n} values`);
      if (boundary !== "open" && (left !== undefined || right !== undefined))
        invalid(`${name}: fixed ghost values require open boundaries`);
      if (reaction.length && reaction.length !== fields.length) invalid(`${name}: reaction needs one coefficient per field`);
      for (const [key, value] of Object.entries(spec)) {
        if (typeof value === "number") finite(value, `${name}.${key}`);
      }
      const f = field(n, name, initial ?? 0, spec.diffusion);
      for (let i = 0; i < values.length; i++) f.u[i + 1] = finite(values[i], `${name}.values`);
      reactionRate = Math.max(reactionRate, reaction.reduce((sum, x) => sum + Math.abs(finite(x, "reaction")), 0));
      return { ...f, spec };
    });
    return { n, dx, boundary, fields: grid, maxDt: reactionRate ? 1 / reactionRate : Infinity };
  }

  function prepareFields({ n, fields, boundary }) {
    for (const { u, flux, speed, spec } of fields) {
      const { velocity, quadratic, left, right } = spec;
      u[0] = boundary === "periodic" ? u[n] : left ?? u[1];
      u[n + 1] = boundary === "periodic" ? u[1] : right ?? u[n];
      for (let i = 0; i <= n + 1; i++) {
        flux[i] = u[i] * (velocity + quadratic * u[i]);
        speed[i] = Math.abs(velocity + 2 * quadratic * u[i]);
      }
    }
  }

  // All reaction rows read the same post-transport state. Reuse the physical flux scratch buffers.
  function react({ n, fields }, dt) {
    for (const { flux, spec: { source, reaction } } of fields) {
      if (!source && !reaction.length) continue;
      for (let i = 1; i <= n; i++) {
        let rate = source;
        for (let j = 0; j < reaction.length; j++) rate += reaction[j] * fields[j].u[i];
        flux[i] = rate;
      }
    }
    for (const { u, flux, spec } of fields) {
      if (spec.source || spec.reaction.length)
        for (let i = 1; i <= n; i++) u[i] += dt * flux[i];
    }
  }

  // Rusanov flux plus centered diffusion. One shared face value makes the interior contributions cancel.
  function faces({ n, dx, fields, boundary }) {
    let maxRate = 0;
    for (const { u, speed, flux, face, diffusion } of fields) {
      const d = diffusion / dx;
      for (let i = 0; i <= n; i++) {
        const a = Math.max(speed[i], speed[i + 1]);
        maxRate = Math.max(maxRate, a + 2 * d);
        face[i] = 0.5 * (flux[i] + flux[i + 1]) - (0.5 * a + d) * (u[i + 1] - u[i]);
      }
      if (boundary === "closed") face[0] = face[n] = 0;
    }
    return maxRate;
  }

  function transport({ n, dx, fields }, dt) {
    const ratio = dt / dx;
    for (const f of fields) {
      const { u, face } = f;
      f.inlet += dt * face[0];
      f.outlet += dt * face[n];
      for (let i = 1; i <= n; i++) u[i] += ratio * (face[i - 1] - face[i]);
    }
  }

  // A coupled isothermal mass/momentum law with a relaxing equilibrium speed.
  function equilibrium(p, r) {
    return 1 / (1 + Math.exp((r - p.criticalDensity) / p.transitionWidth)) - p.jamSpeed;
  }

  function initTraffic(n, dx, config) {
    const p = {
      soundSpeed: 0.27, viscosity: 0.003, criticalDensity: 0.25, transitionWidth: 0.06,
      relaxation: 0.6, inflow: 0.077, rampSpeed: 0.25, demand: 0.016, cycle: 3, duty: 0.2,
      target: 0.19, freeRate: 0.12, gain: 2, maxRate: 0.045, rampWidth: 8, ...config,
    };
    for (const [key, x] of Object.entries(p)) {
      if (typeof x === "number" && finite(x, key) < 0) invalid(`${key} must be nonnegative`);
    }
    for (const key of ["transitionWidth", "relaxation", "inflow", "cycle", "duty", "rampWidth"]) positive(p[key], key);
    if (p.duty > 1) invalid("duty must be at most 1");
    p.jamSpeed = 1 / (1 + Math.exp((1 - p.criticalDensity) / p.transitionWidth));
    let lo = 0, hi = 0.19;
    if (hi * equilibrium(p, hi) < p.inflow) invalid("inflow exceeds the free-flow bracket");
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (mid * equilibrium(p, mid) < p.inflow) lo = mid;
      else hi = mid;
    }
    if (lo < 0.001) invalid("inflow is below the density floor");
    if (p.ramps.length * p.rampWidth > n) invalid("ramp widths exceed the grid");
    const ramps = p.ramps.map(x => {
      const start = 1 + Math.floor(finite(x, "ramp position") * n);
      if (start < 1 || start + p.rampWidth + 4 > n) invalid("ramp and downstream sensor must fit on the grid");
      return { start, queue: 0, arrived: 0, merged: 0, meter: Math.min(0.008, p.maxRate) };
    });
    const fields = [field(n, "density", lo, 0), field(n, "momentum", lo * equilibrium(p, lo), p.viscosity)];
    return {
      n, dx, fields, boundary: "open", maxDt: Math.min(p.relaxation, 0.3 * dx / (1.2 + p.soundSpeed)),
      traffic: { p, ramps, inletDensity: lo, backlog: 0, samples: [[0, 0]] },
    };
  }

  function prepareTraffic({ n, fields: [mass, momentum], traffic: { p, backlog, inletDensity } }) {
    const r = mass.u, q = momentum.u;
    r[0] = backlog > 1e-4 ? r[1] : inletDensity;
    q[0] = backlog > 1e-4 ? q[1] : p.inflow;
    r[n + 1] = Math.min(r[n], 0.15);
    q[n + 1] = r[n + 1] * equilibrium(p, r[n + 1]);
    for (let i = 0; i <= n + 1; i++) {
      const v = q[i] / r[i];
      mass.flux[i] = q[i];
      momentum.flux[i] = q[i] * v + p.soundSpeed ** 2 * r[i];
      mass.speed[i] = momentum.speed[i] = Math.abs(v) + p.soundSpeed;
    }
  }

  function trafficSources({ n, dx, fields: [mass, momentum], traffic }, dt) {
    const { p, ramps } = traffic, r = mass.u, q = momentum.u;
    traffic.backlog = Math.max(0, traffic.backlog + dt * (p.inflow - mass.face[0]));
    for (const ramp of ramps) {
      const end = ramp.start + p.rampWidth;
      const downstream = (r[end + 2] + r[end + 3] + r[end + 4]) / 3;
      if (p.metered) ramp.meter = Math.min(p.maxRate, Math.max(0, ramp.meter + dt * p.gain * (p.target - downstream)));
      const rate = Math.min(p.metered ? ramp.meter : p.freeRate, ramp.queue / dt);
      let merged = 0;
      for (let i = ramp.start; i < end; i++) {
        const add = Math.min(rate * dt / (p.rampWidth * dx), 0.2 * Math.max(0, 0.9 - r[i]));
        r[i] += add;
        q[i] += add * p.rampSpeed;
        merged += add * dx;
      }
      ramp.queue = Math.max(0, ramp.queue - merged);
      ramp.merged += merged;
    }
    for (let i = 1; i <= n; i++) {
      if (r[i] < 0.001) r[i] = q[i] = 0.001;
      q[i] = Math.max(0, q[i] + dt * (r[i] * equilibrium(p, r[i]) - q[i]) / p.relaxation);
    }
  }

  function advance(s, prepare, sources) {
    let remaining = DT;
    // Bound work per clock tick even for pathological grids or coefficients.
    const limit = Math.min(4096, Math.floor(2e6 / (s.fields.length * s.n)));
    for (let count = 0; remaining > 0; count++) {
      if (count >= limit) throw new CracktroSim.SimError(CracktroSim.Code.RESOURCE_EXHAUSTED, "too many PDE substeps; coarsen the grid or reduce coefficients");
      prepare(s);
      const rate = faces(s);
      const dt = Math.min(remaining, s.maxDt, rate ? 0.8 * s.dx / rate : remaining);
      if (!Number.isFinite(rate) || !(dt > 0)) invalid("non-finite PDE rate or vanishing time step");
      transport(s, dt);
      sources(s, dt);
      remaining -= dt;
    }
    for (const f of s.fields) {
      finite(f.inlet, "inlet");
      finite(f.outlet, "outlet");
      for (let i = 1; i <= s.n; i++) finite(f.u[i], f.name);
    }
  }

  function step(s, ctx) {
    if (!s.traffic) return advance(s, prepareFields, react);
    // Sample forcing on the logical clock, not on renderer frames or adaptive solver substeps.
    const { p, ramps, samples } = s.traffic;
    for (const [k, ramp] of ramps.entries()) {
      const phase = ((ctx.time + k * 0.37 * p.cycle) % p.cycle) / p.cycle;
      if (phase < p.duty) {
        const amount = DT * p.demand / p.duty * (0.8 + 0.4 * ctx.random());
        ramp.queue += amount;
        ramp.arrived = finite(ramp.arrived + amount, "ramp arrivals");
      }
    }
    advance(s, prepareTraffic, trafficSources);
    if ((ctx.step + 1) % 25 === 0) {
      samples.push([(ctx.step + 1) / HZ, s.fields[0].outlet]);
      if (samples.length > 25) samples.shift();
    }
  }

  function publicState(s, { time }) {
    const fields = s.fields.map(({ name, u, inlet, outlet }) => {
      const values = u.subarray(1, s.n + 1);
      const integral = finite(s.dx * values.reduce((sum, x) => sum + x, 0), "field integral");
      return { name, values, inlet, outlet, integral };
    });
    const state = { dx: s.dx, fields };
    if (s.traffic) {
      const { samples, ramps, backlog, p } = s.traffic, [start, out] = samples[0];
      state.traffic = {
        speed: fields[1].integral / fields[0].integral, backlog, metered: p.metered,
        throughput: time - start > 0.2 ? (fields[0].outlet - out) / (time - start) : 0,
        ramps: ramps.map(({ queue, merged, arrived, meter }) => ({ queue, merged, arrived, meter })),
      };
    }
    return state;
  }

  CracktroSim.simulator({
    service: "cracktro.sim.v1.Pde1d", model: "fixed-step", dt: DT,
    capabilities: { deterministic: true, checkpointing: true, backwardSeek: true, replay: true },
    types: {
      Config: {
        cells: [1, "uint32"], length: [2, "double", "optional"], boundary: [3, "string", "optional"],
        fields: [4, "Field", "repeated"], traffic: [5, "Traffic"],
      },
      Field: {
        name: [1, "string"], initial: [2, "double", "optional"], values: [3, "double", "repeated"],
        velocity: [4, "double"], quadratic: [5, "double"], diffusion: [6, "double"],
        source: [7, "double"], reaction: [8, "double", "repeated"],
        left: [9, "double", "optional"], right: [10, "double", "optional"],
      },
      Traffic: {
        metered: [1, "bool"], ramps: [2, "double", "repeated"], rampWidth: [3, "uint32", "optional"],
        soundSpeed: [4, "double", "optional"], viscosity: [5, "double", "optional"],
        criticalDensity: [6, "double", "optional"], transitionWidth: [7, "double", "optional"],
        relaxation: [8, "double", "optional"], inflow: [9, "double", "optional"], rampSpeed: [10, "double", "optional"],
        demand: [11, "double", "optional"], cycle: [12, "double", "optional"], duty: [13, "double", "optional"],
        target: [14, "double", "optional"], freeRate: [15, "double", "optional"],
        gain: [16, "double", "optional"], maxRate: [17, "double", "optional"],
      },
      State: { dx: [1, "double"], fields: [2, "Profile", "repeated"], traffic: [3, "Road"] },
      Profile: {
        name: [1, "string"], values: [2, "double", "repeated"], integral: [3, "double"],
        inlet: [4, "double"], outlet: [5, "double"],
      },
      Road: {
        speed: [1, "double"], throughput: [2, "double"], backlog: [3, "double"],
        metered: [4, "bool"], ramps: [5, "Ramp", "repeated"],
      },
      Ramp: { queue: [1, "double"], merged: [2, "double"], arrived: [3, "double"], meter: [4, "double"] },
      Metering: { enabled: [1, "bool", "optional"] },
    },
    config: "Config", state: "State", init, step, publicState,
    peek: (_, ctx) => (ctx.step + 1) / HZ,
    checkpoint: s => structuredClone(s), restore: data => structuredClone(data),
    commands: {
      SetMetering: {
        request: "Metering", response: "Metering",
        handle(s, { enabled }) {
          if (!s.traffic || enabled === undefined) invalid("SetMetering requires traffic and enabled");
          s.traffic.p.metered = enabled;
          return { enabled };
        },
      },
    },
  });
})();
