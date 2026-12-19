# 1D PDE and traffic simulators

Load to simulate fields along a line (heat, diffusion, advection, reaction) or road traffic with
`CracktroSim.pde1d`.

## Declarative 1D PDEs

`CracktroSim.pde1d(config)` returns options for `create` or one `attach` `sims` entry, not a
running handle. The scaffold detects `CracktroSim.pde1d` or `pde1d.js`; `--with pde1d` copies
`sim` and the worker model. Load **only** `sim.js` after the runtime. No model file, expression
strings, config callbacks or main-thread solver work.

```js
// Inside build(): display the cell averages; the slide owns the view.
const profile = h("output", { "aria-label": "Temperature by cell" });
const heat = CracktroSim.pde1d({
  cells: 4, length: 1, boundary: "periodic",
  fields: [{ name: "temperature", values: [1, 0, 0, 0], diffusion: 1 }],
});
return CracktroSim.attach({ group: "dark", el: h("section", { class: "slide" }, profile) }, {
  sims: { heat },
  ready({ heat }) {
    heat.bind(profile, "fields.0.values", { format: xs => xs.map(x => x.toFixed(2)).join(" / ") });
  },
});
```

`cells` 2–4096; `length` positive (default 1). Choose **one** of:

- `fields`: 1–8 uniquely named fields in display order, each with uniform `initial` (default 0)
  or `values` (one finite cell average per cell). `boundary`: `periodic` (default), `closed` (zero
  flux at both ends) or `open` (ghost copies the adjacent cell unless the field sets fixed `left`
  / `right` ghost values; a ghost value is not a forced flux).
- `traffic`: coupled `density` and `momentum` with their own initial state and open boundaries
  ([below](#traffic-comparison)).

Per field `u`: flux `u * (velocity + quadratic * u)`. Signed `velocity` = advection,
`quadratic: 0.5` = Burgers, nonnegative `diffusion` = smoothing. After transport add
`dt * (source + dot(reaction, transportedValues))` per cell; all rows read the same transported
values in declaration order. Coefficients default to 0. Transfer A → B:

```js
const transfer = CracktroSim.pde1d({ cells: 32, boundary: "closed", fields: [
  { name: "A", initial: 5, reaction: [-2, 0] },
  { name: "B", reaction: [2, 0] },
] });
```

- One logical step = 0.01 time units. Explicit finite volume with Rusanov face fluxes and centered
  diffusion; substeps keep `dt / dx * (waveSpeed + 2 * diffusion / dx)` ≤ 0.8. Reactions are
  simultaneous; the largest absolute row sum also limits `dt` (no stability guarantee for arbitrary
  reaction systems). Extremely stiff settings fail with `RESOURCE_EXHAUSTED` instead of stalling.
- Snapshots: `state.dx`, `state.fields[]` with `name`, `values` (no ghosts; cell `i` centered at
  `(i + 0.5) * dx`), `integral`, `inlet`, `outlet` (time-integrated signed face fluxes). Before
  sources, the integral changes only by inflow − outflow. Types: `CracktroDeck.Sim.Pde1dConfig`,
  `Pde1dState`.

### Traffic comparison

Illustrative law from the [steady-throughput worker](https://github.com/githubnext/the-factory-mindset/blob/faf8bd4f0087ea8faa9b2e85ceb96537efd108d3/cracktro/deck/workers/steady-throughput.js#L4-L74).
Attach both with `sync: true` and the **same seed** (arrivals are sampled on the fixed logical
clock, not from rendering or adaptive substeps). Expect the same regimes, not identical
trajectories to the old deck.

```js
const traffic = { ramps: [0.22, 0.5, 0.78] };
const sims = {
  free: { ...CracktroSim.pde1d({ cells: 300, traffic }), seed: 20261215 },
  metered: { ...CracktroSim.pde1d({ cells: 300, traffic: { ...traffic, metered: true } }), seed: 20261215 },
};
return CracktroSim.attach({ group: "dark", el }, {
  sims, sync: true,
  ready(_, slide, clock) {
    clock.onFrame(({ free, metered }, position) => {
      drawComparison(free.state.traffic, metered.state.traffic, position.time);
    });
  },
});
```

Normalized road starts in free flow. Density travels with momentum; momentum has pressure,
viscosity and relaxation toward a decreasing logistic speed. Queued arrivals change the upstream
ghost; the downstream ghost uses equilibrium at density capped at 0.15. Ramps add mass and
momentum before the density floor (0.001) and nonnegative momentum clamp (not conservative).
`traffic` defaults:

| Mechanism | Settings |
|---|---|
| Flow | `inflow: 0.077`, `soundSpeed: 0.27`, `viscosity: 0.003`, `relaxation: 0.6`, `criticalDensity: 0.25`, `transitionWidth: 0.06` |
| Ramps | `ramps: []` (fractional starts), `rampWidth: 8` cells, `rampSpeed: 0.25`, `demand: 0.016` per ramp, `cycle: 3`, `duty: 0.2` |
| Release | `metered: false` uses `freeRate: 0.12`; otherwise the integral controller starts at 0.008 (capped), `target: 0.19`, `gain: 2`, `maxRate: 0.045` |

- Leave five cells after each ramp for the downstream sensor.
- Switch with `await handle.commands.SetMetering({ enabled: true })`; command, queues and seeded
  forcing follow normal checkpoint/seek/replay.
- `state.traffic`: `speed` (integrated momentum ÷ integrated density), `throughput` (outlet flux
  over a ~6-time-unit rolling window, 0 through 0.2), `backlog`, `metered`, `ramps[]` (`arrived`,
  `merged`, `queue`, `meter`). Model quantities, not car counts; render lanes, particles and unit
  conversions separately.

**Checks** (skill directory): `lean -DwarningAsError=true engine/pde1d.lean` and
`node --test engine/pde1d.test.mjs`. Lean proves exact rational transport balance, linear mixing
under its CFL hypothesis, reaction transfer, equilibrium with matching ghosts, ramp bounds and that
paired integer steps share logical time; not floating-point rounding, logistic calibration or
continuum convergence. Worker tests check the heat pulse and both road regimes.
