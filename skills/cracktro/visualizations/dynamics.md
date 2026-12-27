---
keywords: viz-dynamics, CracktroViz dynamics, phase portraits, direction fields, nullclines, equilibrium detection, linear stability, attraction basins, bifurcation diagrams, parameter sweeps
---

# Phase portraits and stability with the CracktroViz dynamics worker

Use a phase portrait to ask where a two-state system moves next. Use a
bifurcation diagram for **equilibria**, not to show where a simulation
happened to stop. All examples here are illustrative, in model units.

Use `CracktroViz.compute("dynamics", config)` for a worker layout with the
[shared visualization controls](../visualization-engines.md). Scaffold with
`--with viz-dynamics` to force inclusion; `--with dynamics` selects the stock simulator.
Inside the worker the adapter shares [CracktroDynamics](../dynamics.md)
model laws, the RK4 step and output clock, linear stability, sampling and
convergence routines. It doesn't install another player or change the native
model registry. Use `--with phase` and `CracktroDynamics.compute` for native
traces, interventions, adaptive integration, ensembles or branches.
The [typed layout](../engine/viz-dynamics.d.ts) returns a
JSON scene without a DOM or clock. Only `marks` use screen coordinates.

## Start with a damped oscillator

```js
const phase = await CracktroViz.compute("dynamics", { model: "oscillator", parameter: 0.35 });
```

Dots start the trajectories. Read `field` for positions and velocities;
arrows show **direction**, normalized after projection, not speed. Positive
y is up. `nullclines.dx` and `.dy` are sampled line segments where the
corresponding derivative vanishes. Crossing one does not mean motion stops:
both derivatives must vanish at an equilibrium.

Choose an autonomous planar `model`. `parameter` is `p` (default 1).
Built-in equilibrium locations use **analytical** formulas, evaluated in
floating point. Only equilibria within the state domains appear.

| Model | `x'` | `y'` | Equilibria |
|---|---|---|---|
| `planar-pitchfork` (default) | `p*x - x^3` | `-y` | Origin, plus `(±sqrt(p), 0)` for `p > 0` |
| `unforced-duffing` | `y` | `p*x - x^3 - 0.8*y` | Same locations, different motion |
| `oscillator` | `y` | `-x - p*y` | Origin |
| `hopf` | `(p - x^2 - y^2)*x - y` | `x + (p - x^2 - y^2)*y` | Origin |

`planar-pitchfork` adds independent transverse decay to the native **scalar**
pitchfork, turning the positive-p origin into a saddle. `unforced-duffing`
fixes the native periodic drive to zero (`gamma: 0`, `delta: 0.8`,
`alpha: -p`, `beta: 1`); a driven system needs the drive phase too.
`hopf` sets `mu: p`, `omega: 1`. In all three, p is in `[-10,10]`.
`oscillator` uses `damped` with `omega: 1`, `gamma: p` for `[0,40]`;
negative p down to -40 models active gain, not passive damping.

`equilibria` gives `point`, `method`, residual speed, Jacobian `trace` and
`determinant`. The **local linearization** has a saddle (diamond) for a
negative determinant. With positive determinant, negative trace means
stable (filled circle), positive trace unstable (open circle). A singular
or nearly singular matrix, or nearly zero real parts, can be inconclusive
(open square). In particular, don't infer nonlinear stability from the
imaginary eigenvalues at `hopf`, `p = 0`. Built-in classifications use a
numerical Jacobian and real-part tolerance `1e-8`, not an analytical proof.

## Compare initial states and basins

```js
const wells = await CracktroViz.compute("dynamics", {
  view: "basins", model: "unforced-duffing", parameter: 1,
  seeds: [[-0.35, 1.1], [-0.35, -0.4]],
  grid: 31, field: 11, nullclines: 48, dt: 0.05, steps: 320
});
```

Both seeds start left of zero. At time 16 the first is near the right
well and the second near the left. `trajectories` contains the numerical
RK4 `points` and `times`, including the initial sample. At the first step
outside the box the path ends at its last in-box point and sets `escaped`.
Roundoff-sized overshoots snap to the inclusive boundary. A path with only
its seed has no line geometry. Set `timeDepth` to request indexed 3D line `geometry` with elapsed
time, centered at half the requested duration and scaled by this factor, on Z.
This is the time-depth view in the [laboratory](examples/deck.js).

`basins` samples cell centers, left to right from the bottom row up. A
cell's `target` names a stable equilibrium only if its trial is nearby
at **every sample** from 90% of the steps (rounded down) through the end.
Distance uses axis spans as units. The common radius is 0.02 or one third
of the closest sink-to-other-equilibrium distance, whichever is smaller.
`target: null` means
unresolved (faint) or `escaped: true` (darker). These are **finite-time
estimates**, not certified basins. Slow convergence, a cycle or a narrow
boundary can defeat the estimate. An exit need not mean divergence.

## Change the parameter, not the initial conditions

```js
/** @type {CracktroViz.Config<"dynamics">} */
const family = { model: "planar-pitchfork", range: [-1, 2], samples: 61 };
const branches = await CracktroViz.compute("dynamics", { ...family, view: "bifurcation" });
const afterTwo = await CracktroViz.compute("dynamics", {
  ...family, view: "sweep", seeds: [[-0.1, 0], [0.1, 0]], dt: 0.05, steps: 40
});
```

Both views sample the inclusive `range` instead of `parameter`. In each
`sweep` row, `bifurcation` plots equilibrium x against p and returns
`equilibria`. The pitchfork has one equilibrium below zero and three above.
`sweep` restarts every seed at every p and plots **final x**, returning
`endpoints` in seed order (`null` for exits). It does not follow a branch
or continue from a previous run. Samples can miss transitions, and two
states with the same x can overlap. Neither plot tracks periodic orbits.

## Custom polynomial or recorded simulation

```js
const custom = await CracktroViz.compute("dynamics", {
  model: { dx: [[0, 0, 0, 1], [-1, 1, 0], [1, 1, 2]], dy: [[0.5, 0, 0], [-1, 0, 1]] },
  parameter: 0.3, xDomain: [-1, 1], yDomain: [-1, 1], seeds: [[0, 0]]
});
```

Each term `[constant, i, j, slope]` contributes
`(constant + slope*p) * x^i * y^j`; omit `slope` for zero. Use at most
10 terms per component, nonnegative integer exponents with `i + j <= 3`,
and no functions or source strings. Here `x' = p - x + x*y^2`, `y' = 0.5 - y`.
The candidate near `(0.4, 0.5)` is **numerical** (`method: "newton"`).
A 9 by 9 grid starts at most 24 Newton steps per start using polynomial
derivatives. A small step (at most `1e-10`) and residual (at most `1e-8`)
are both required. The Jacobian must remain invertible relative to its
change on the final step. Roots within `1e-7` are merged. Numerical IDs
use the estimated position, not a branch rank: changed estimates fade
rather than imply a continuation. Ill-conditioned steps
and steps leaving the box stop that search. Singular, closely spaced or
poorly scaled roots can be missed; an empty list does not prove absence.

Already running [CracktroSim.dynamics](../simulator-engineering.md#stock-and-flow-dynamics)?
Pass a successful snapshot, **not** its worker or equations:

```js
const recorded = await CracktroViz.compute("dynamics", {
  snapshot: sim.latest(), stocks: ["used", "stock"]
});
```

This selects `history` automatically. It plots the two named stocks
(default: first two) from the retained 1–128 samples in `snapshot.state.history`,
using model time. Axes fit the data unless pinned to domains covering every
sample. This is the worker's recorded Euler simulation, not RK4; no field
or stability is inferred. Do not specify `model` with a snapshot.

## Limits and accessible presentation

- `width` and `height` default to 640 and 400. `xDomain` and `yDomain`
  default to `[-2, 2]` for models. Explicit domains and `range` (default
  `[-1, 1]`) must increase by at least `1e-6`. Keep endpoints, coefficients,
  slopes and parameters finite and within ±1,000,000. Unequal axis scales
  distort angles. Pin scales, seed order and grid sizes across transitions.
- `field` (default 13, max 32) and `nullclines` (default 40, max 96) are
  counts per side; zero disables the layer. Work and storage grow with the
  squares of these counts. Marching squares can miss tangencies, zero
  plateaus or small loops. Refine the grid before relying on a crossing.
- Use up to 16 in-domain seeds (default two for `phase` and `sweep`, none
  for `basins`; a sweep needs at least one). `steps` is 1–1024 (240);
  `dt` is positive and at most 1 (0.05). Halve `dt` and double `steps` to
  check sensitivity at the same horizon. Fixed steps can be unstable.
- `grid` is 2–64 (23), `samples` is 2–201 (61). Integration work is
  `steps * (grid^2 + seeds.length)` for basins, `steps * seeds.length`
  for phase and that times `samples` for sweeps. Above 500,000 steps
  the layout throws. Basin trials and sweeps retain outcomes, not paths.
  Bifurcation search cost grows linearly with `samples`.
- Use `summary` and the raw results for a reading table with units,
  initial conditions, outcomes and uncertainty. Explain the symbols;
  don't rely on basin color alone. Use keyboard-accessible steps and
  settled scenes for reduced motion and export. Interpolated frames are
  not computed solutions, especially across changes in branch count.

## Primary references

- Kutta (1901), [Beitrag zur näherungsweisen Integration totaler Differentialgleichungen](https://www.leo-bw.de/en-GB/detail/-/Detail/details/DOKUMENT/bsz_swb/1185982817/Beitrag+zur+n%C3%A4herungsweisen+Integration+totaler+Differentialgleichungen+vorgelegt+von+Wilhelm+Kutta), on Runge–Kutta integration.
- Hartman (1960), [A lemma in the theory of structural stability of differential equations](https://doi.org/10.1090/S0002-9939-1960-0121542-7), on local behavior near hyperbolic equilibria.
- Nielson and Hamann (1991), [The asymptotic decider](https://doi.org/10.1109/VISUAL.1991.175782), on ambiguous contour cells.
