---
keywords: CracktroDynamics.observations, simulator snapshots, Monte Carlo uncertainty, empirical drift, delay embedding, recurrence plot, Poincaré section, return map, Lyapunov, first passage
---

# Analyze observed trajectories

Use `CracktroDynamics.observations` to ask **what did these runs visit, and
how often?** A path is not an equation. A projection can hide state, a
coalesced publication can miss a turn and noise can separate nearby starts.
Do not infer a field, equilibrium, basin, causal effect or an unvisited future
from a single recording. For an intervention use a justified
[model](models.md) instead. See [setup](../dynamics.md),
[story recipes](recipes.md) and the [API types](../engine/phase-observations.d.ts).

## Bring in any CracktroSim worker

Collect **accepted** [snapshots](../simulator-slides.md) via `handle.subscribe`
or `onFrame` (the latter may skip additional samples). Keep a bounded slice
of one instance and run. Unsubscribe on leave. Split resets, seeks, repeated
positions, missing intervals and changes of regime into separate windows.
Use the simulator clock, not wall time or the animation playhead.

```js
// frames: completed snapshots of a two-stage pipeline, one per distinct time.
const D = CracktroDynamics;
const O = D.observations;
const path = O.fromSnapshots(frames, {
  id: "baseline", time: "time", seed: 42, stochastic: true,
  provenance: "Synthetic pipeline, randomized service durations, scenario A",
  fields: [
    { name: "review", path: "stages.1.queued", unit: "jobs" },
    { name: "ci", path: "stages.0.queued", unit: "jobs" },
    { name: "done", path: "completed", unit: "jobs" },
  ],
  project: [1, 0],
});
```

- `fields` defines the full **recorded** state `x`, not private simulator
  state. Supply unique names, units (`"1"` for dimensionless) and optionally
  inclusive `domain: [min, max]`. Paths are own properties below `state`;
  `path` defaults to `name`. Nested arrays use decimal indices. No expressions.
- `time` selects `position.step` (default `"step"`), `position.time`
  (`"time"`) or a state clock, e.g. `{ path: "time" }` for stock–flow
  dynamics. A step can mean an event, not a second. The result is a trace
  with `kind: "observed"`, `samples: [{ t, x, y }]`, `variables`, `axes`,
  `source` (clock, IDs if present, dropped/coalesced counts), `provenance`
  and `assumptions`. Keep config, units, interventions and RNG seed alongside.
  A zero drop count **does not** prove every integration step was published.
- `y` defaults to a copy of `x`. `project` indexes `x`, starting at zero.
  In a **reviewed file only**, a field can use a pure `read(snapshot)`
  instead of a path; `project(x)` may return a numeric array. Label custom
  units and axes explicitly. Never accept executable content from data.
- Analytical functions also accept [model traces](models.md) without
  `source`. `axis` indexes `y`, default `0`. Use consistent axes, scales,
  units, time origins and cadence across runs; they are not converted.
  Distances use unscaled Euclidean coordinates.

**Worker:** use `await D.compute({ op: "observations", model: "recurrence",
args: [path, { radius: 1 }] }, { signal })` for a large calculation.
`model` here is the exact method name below, `args` its positional arguments.
Use plain data only. Apply any trusted `read`/`project` functions **before**
dispatch. In Node `import "./engine/phase-observations.js"` from the skill
root installs the same synchronous API without a simulator or DOM.

## Support, spread and confidence

```js
// Runs of the same study with independently randomized inputs.
const spread = O.ensemble(paths, { axis: 0, quantiles: [.1, .5, .9], independent: true });
const grid = { domain: [[0, 24], [0, 24]], bins: [8, 8] };
const visits = O.occupancy(paths, grid);
const drift = O.drift(paths, { ...grid, lag: 1, minRuns: 5, independent: true });
```

- `O.ensemble(traces, options)` **summarizes** existing paths;
  `await D.compute({ op: "ensemble", model, options })` **generates** runs. Each `points` entry
  has `t`, support `n`, `mean`, sample `variance`, nearest-rank `quantiles`
  (default `[.05, .5, .95]`), `stderr`, and `ci95`. Match times exactly:
  no interpolation, padding, or silent deletion of sparse times. Report
  changing support and possible survivor bias. Quantiles describe spread,
  not confidence in the mean.
- `independent` defaults to `false`. Only set it for independent replicates,
  not repeated frames, overlapping windows, shared seeds or matched
  scenarios. With it, mean intervals are **pointwise normal approximations**
  (mean ± 1.96 standard errors), unreliable at small support. Without it,
  `stderr` and `ci95` are `null`. Variance and intervals are `null` for `n < 2`.
- `confidenceRegion(traces, { axes: [0,1], independent: true })` returns
  per-time `points` with `n`, `center`, sample `covariance` and a **95%
  confidence ellipse for the mean**, not the location of an individual.
  Hotelling's two-dimensional T² region assumes independent bivariate
  normal replicates at each time. `ellipse` gives half-axis `radii` and
  major-axis `angle` in radians, or `null` for fewer than three runs,
  singular covariance or no independence assertion. Label all regions
  pointwise; they do not cover the whole trajectory simultaneously.
- `occupancy`, `transitions` and `drift` take two `axes` (default `[0,1]`), required
  `domain` and `bins` (default `[16,16]`). Row-major, first row at minimum
  Y, bins closed on the left and the last includes the maximum.
  `occupancy` returns `counts`, `total`, `outside` and [renderable](rendering.md)
  `values` = counts divided by **all** samples. `density` divides that
  visitation mass by cell area. One path is enough.
  Frequent observations dominate; event frequency is not residence time.
- `drift` needs **multiple distinct runs**. For each lagged pair,
  assign the change divided by elapsed time to the starting bin. Average
  within each visiting run, then equally across runs. `cells` expose `center`,
  transition `count`, `runs`, and per-component moments. `components` is
  `null` below `minRuns` (default and minimum 2); no smoothing into empty
  bins. `outside` counts out-of-domain starts, `skipped` counts transitions
  across intervention events. `vectors` includes only supported glyphs,
  with `delta` in units per clock unit. Label as **empirical finite-lag
  rates**, not a deterministic field. Show support and uncertainty; check
  sensitivity to lag, cadence, bin size, projection and random seed.

### How often did the system change regime?

```js
const moves = O.transitions(paths, { ...grid, independent: true });
const levels = O.regimes(paths, { axis: 0, cuts: [5, 20], lag: 1 });
```

Both return sparse `transitions` rows (`from`, `count`, visiting `runs`,
`edges`) including self-loops. For the grid, cell IDs start at zero; `-1`
is outside the domain. For regimes, values equal to a cut move up: the
example uses below 5, 5 through less than 20, and at least 20. Each observed
edge carries destination `to`, `count`, pooled conditional `frequency` and
`mean` of **per-run** conditional proportions. A visiting run with no such
edge contributes zero to the mean. `stderr` describes this mean if runs
are independent and at least two visited that origin, otherwise `null`.
`lag` counts samples. Pairs spanning marked interventions are `skipped`.
Report the lag, cuts and support. A missing transition is not an impossible
one, nor is a matrix of counts proof of Markov dynamics.

### When did a run cross a threshold or recover?

```js
const overflow = O.firstPassage(paths, { axis: 0, threshold: 20, independent: true });
// Study sampled at step 40, the predeclared intervention time.
const recovered = O.recovery(paths, {
  axis: 0, start: 40, target: 3, tolerance: 1, dwell: 3, independent: true,
});
```

Passage is at or above the threshold (`direction: -1` means at or below).
Recovery is within the specified absolute tolerance, including its edges.
`start` must occur in each path (defaults to each first sample for passage,
required for recovery). `dwell` consecutive qualifying readings, default 1,
confirm the event at the **last** reading. Earlier events don't count.
Choose a disturbance start, not a time when the system is already healthy.

Keep `records` for each run: absolute sampled `t` and elapsed `duration`.
Unreached runs have `t: null`, `censored: true` and duration through the
last sample. Do not average only successful runs. The Kaplan–Meier `curve`
reports `atRisk`, `events`, `censored` and `survival` (not yet reached) by
duration. `median` is `null` if survival never falls to half. This estimate
requires noninformative censoring. Greenwood `stderr` is available only
for independent replicates and interior survival estimates. Late estimates
with little support are fragile. No within-step interpolation.

### Monte Carlo batches are not independent runs

```js
// Positive, increasing trial counts from a CracktroSim.monteCarlo worker.
const pilot = O.monteCarlo(batches, { id: "pilot", experiment: "wait", unit: "days" });
const last = pilot.samples.at(-1);
const interval = pilot.uncertainty.at(-1).interval;
```

`t` is completed **trials**, `y[0]` the cumulative mean. This adapter keeps
the worker's seed and `uncertainty: [{ t, interval }]`. Before two trials
`interval` is `null`; afterwards it carries `stderr`, `low`, `high` from
the [worker's mean interval](../simulator-engineering.md#monte-carlo-experiments).
Skip the initial zero-trial snapshot. Batches share their earlier trials:
don't feed them back as independent observations, outcomes, or deterministic
dynamics. Use the worker's paired differences for matched experiments.

## Diagnose returns and sensitivity

```js
const orbit = await D.compute({ op: "run", model: "harmonic", options: { dt: .05, steps: 800 } });
const plane = { axis: 0, level: 0, direction: 1 };
const { crossings, periods } = O.section(orbit, plane);
const returns = O.returnMap(orbit, { section: plane, axis: 1 });
const reconstructed = O.delay(orbit, { axis: 0, lag: 31, dimension: 2 });
const repeats = O.recurrence(reconstructed, { radius: .1, theiler: 20 });
```

- `section` defaults to the plane above. Direction `1` rises, `-1` falls,
  `0` accepts both. A segment arriving exactly on the plane counts once.
  `crossings` carry `t`, interpolated `y`, direction, index `before` and
  `segment`. `periods` are between accepted crossings in the same segment;
  mixing directions need not give full periods. Intervention endpoints are
  skipped. Only interpolate when continuous motion is plausible; repeat at
  finer sampling. Discrete maps have no between-step plane crossing.
- `returnMap` returns `points` and `times` pairs separated by `lag` events
  (default 1). Use all samples, `peaks: true` for strict sampled maxima, or
  `section` for Poincaré returns. It never pairs across marked interventions.
- `delay` keeps `x`, time and trace kind, replacing `y` with current value
  followed by successively older values. Defaults: dimension 2, lag 1
  sample. Incomplete leading vectors are omitted. A delay plot does not
  guarantee embedding, recover hidden state or establish attractor dimension.
- `recurrence` compares **all** `y` coordinates with a required positive
  `radius`. `values` is a symmetric binary grid. `hits / pairs` gives
  `rate` over unordered pairs with index separation greater than `theiler`
  (default 0); the excluded diagonal band is zero, **not** evidence of
  nonrecurrence. Tune radius and exclusion in reported units.
- `period(trace, { axis, minCycles: 3, tolerance: .15 })` scans integer
  lags ≥2 for the first local minimum of lagged RMS difference divided by
  sample SD below or equal to the tolerance. `match` gives the candidate
  `lag`, `period` in clock units, normalized `error`, number of `pairs` and
  `cycles`, or `null` for constant or inconclusive records. Vary cadence,
  `maxLag` and tolerance; a harmonic, short transient or alias can mislead.
- `autocorrelation(trace, { axis, maxLag })` uses centered lag products
  divided by total squared deviation (biased); `points` include support.
  `spectrum(trace, { axis, window })` computes one-sided DFT power per bin
  after mean removal with periodic `"hann"` (default) or `"rectangular"`
  window, normalized by sample count × window energy. Frequencies are cycles
  per clock unit. Check aliasing, trend and leakage before naming a period.
- `divergence(a, b, { space: "state", threshold: 1 })` compares two aligned
  paths in `x` (`"observable"` / `y` by default). `points` give distance,
  natural log growth relative to nonzero initial separation and average
  rate since the start. This directional finite-time Lyapunov estimate
  requires a small perturbation under the same dynamics, before saturation.
  Zero separation makes logs undefined (`null`). `firstPassage` gives
  first sampled time at or above an optional threshold, else `null`.
- `ensembleDivergence(reference, traces, { space: "state", threshold: 1 })`
  returns `spread` (an ensemble summary of distances from a **fixed**
  reference) and `horizons` (first passage of those distances). All paths
  must align. `horizon` is the median elapsed time to lose the specified
  tolerance, possibly `null`. Supply optional `quantiles` and `independent`
  as for `ensemble`. Do not treat a noisy common reference as fixed without
  disclosing the resulting conditional interpretation.
- `lyapunov(trace, { horizon: 6, theiler: 10, start: 0, minPairs: 8 })`
  estimates a **finite-window** log-separation slope (defaults shown).
  For each eligible anchor choose the nearest neighbor outside the temporal
  exclusion band with a complete future. Omit coincident starts. Fit a line
  to mean log distance versus elapsed time from `start` through `horizon`
  sample lags. Inspect `points`, support, `r2` and saturation. Overlapping
  pairs aren't independent. Vary the fit window, lag and projection; compare
  noise and periodic controls. Neither a positive slope nor divergence
  proves chaos. Method: [Rosenstein et al., 1993](https://doi.org/10.1016/0167-2789(93)90009-P).

## Limits

Finite, strictly increasing times; 1–32 coordinates; 65,536 samples per
series or **total** for a batch of up to 1,024 distinct traces. At most
16 quantiles, 31 distinct ordered regime cuts and 128 bins per axis.
Use smaller windows when necessary. `delay`, `period`, `autocorrelation`,
`spectrum` and `lyapunov` require uniform spacing (relative tolerance `1e-7`).
Do not interpolate gaps just to pass this check. `spectrum`: 4–4,096 samples.
`autocorrelation`: at most 1,024 lags (default up to 64), nonconstant data.
`recurrence`: 2–1,024 samples. `period`: ≥6 samples, `maxLag` ≤1,024,
limited by `minCycles` and work budget (defaults to the maximum allowed).
`lyapunov`: horizon ≤128. `maxLag` × samples for period or autocorrelation and samples squared ×
dimension for neighbor search must be ≤16,777,216. Invalid inputs and
unsupported fits throw; display the limitation instead of plotting zeros.
