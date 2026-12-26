---
keywords: CracktroDecision, Pareto frontier, dominance, trade-offs, decision boundaries, response surface, feasible regions, optimization trajectories, sensitivity, tornado diagrams
---

# Compare alternatives with CracktroDecision

Use `await CracktroViz.compute("decision", config)` to see which options survive a trade-off,
where a response meets a target, or which input changes the outcome most.
It plots supplied data, not a solver or a recommendation. The examples are synthetic.

Force `--with viz-decision` when the [scaffolder](../setup-build.md) cannot
see a literal engine name. The worker needs no DOM, callbacks or external libraries.
The [typed result](../engine/viz-decision.d.ts) is a `CracktroViz.Scene`:
only `marks` use screen coordinates. Check `view` for the results below.

## Pareto frontier and dominance

```js
const choices = await CracktroViz.compute("decision", {
  xLabel: "Cost ($/h)", yLabel: "Jobs/h",
  points: [
    { id: "Lean", x: 2, y: 40 },
    { id: "Fast", x: 5, y: 80 },
    { id: "Old", x: 6, y: 55 },
  ],
});
```

`goals` defaults to `["min", "max"]`: minimize x, maximize y. Set each
independently. Fast dominates Old: no worse on either axis and strictly
better on at least one. In the `pareto` result, each `points` entry has
one `dominatedBy` witness or `null`. Filled circles are nondominated.
`frontier` lists their IDs from best x to worst. Exact ties keep all IDs
in string order; coincident points can hide one another.

`tradeoffs` gives the signed `dx` and `dy` between successive distinct
frontier positions: Lean to Fast costs $3/h more for 40 more jobs/h.
The stairs show the two changes separately, not achievable intermediate
options. Noise can change membership; dominance on point estimates is not
a significance test. For more than two objectives, compare the full
profiles with [CracktroMultivariate](multivariate.md) before projecting.

## Response surface, feasible region and optimization trajectory

```js
const search = await CracktroViz.compute("decision", {
  xLabel: "Cache (GiB)", yLabel: "Timeout (s)",
  xDomain: [1, 4], yDomain: [10, 40],
  surface: [[0, 1, 2, 1], [1, 3, 5, 3], [2, 5, 8, 5], [1, 3, 5, 3]],
  threshold: 4,
  trajectory: [[1, 10], [2, 20], [3, 20], [3, 30]],
});
```

`surface[row][column]` samples a scalar on a uniform grid **including**
both domain endpoints. Row zero is the **lowest** y; x increases right,
y up. Domains default to zero-based column and row indices. Tiles show
the nearest sample; more ink means a higher value. The tint and solid
decision boundary use interpolated crossings, not the tile edges.

`threshold` selects values **at or above** the target. To test a budget,
sample budget minus cost and use zero. For several constraints, sample
the smallest signed margin at each node. Refine near intersections:
the sampled margin can miss narrow regions. The `surface` result includes
`feasible` polygons and `boundary` segment pairs per cell in data units.
Both arrays are empty without a threshold. Marching squares interpolates
edges linearly and resolves saddles with the bilinear asymptotic decider.
Coincident grid edges are traced once. Marks use fractional grid positions
even if a physical coordinate rounds to a domain endpoint.
A constant grid equal to the threshold is entirely feasible with no
crossing. Isolated equalities need not enclose area. The sample count in
`summary` is not a measure of area or probability.

Supply `trajectory` alone for the `trajectory` view, or overlay it as
above. It connects recorded `[x, y]` iterates in order, from a square to
a large dot. Paths can cross infeasible space; neither the connecting
segments nor the last point prove feasibility, convergence or optimality.

## Alternative: one-way sensitivity

```js
const drivers = await CracktroViz.compute("decision", {
  baseline: 10, xLabel: "Days",
  factors: [
    { id: "Reviewers", low: 14, high: 8 },
    { id: "Scope", low: 9, high: 12 },
    { id: "Retries", low: 10, high: 11 },
  ],
});
```

Vary one input at a time, holding the others at baseline. `low` and `high`
are **outcomes** at the low and high input settings, not ordered bounds
or confidence intervals. The `tornado` view ranks `factors` by descending
absolute endpoint `span`, breaking ties by ID. Upper and lower bars show
`lowChange` and `highChange` relative to the same baseline, even when both
move the same way. The ranking depends on the chosen ranges. It can miss
interactions and interior extrema.

## Reuse experiments and statistical simulations

Pass a completed [simulation frame](../simulator-statistics.md)'s `state`,
not the worker, config, report alone or rendered text. Save the seed, step,
assumptions and warnings alongside the chart.

```js
// Monte Carlo duration experiments: smaller spread and shorter time are better.
const times = await CracktroViz.compute("decision", { state: pilotState, goals: ["min", "min"] });

// A logistic fit with cache and timeout as predictors, in that order.
const success = await CracktroViz.compute("decision", {
  state: fitState, xDomain: [1, 4], yDomain: [10, 40], threshold: 0.9,
});
```

- [Monte Carlo](../sim/catalog.md#montecarlo): wait for at least two trials.
  Each named experiment becomes a point at sample **standard deviation**
  (not standard error) and mean. For paired comparisons also report the
  worker's `deltaMean` and `deltaStderr`; the frontier ignores uncertainty.
- [Regression](../sim/regression.md): supply both domains for a completed
  two-predictor fit. `report.model` gives the intercept and slopes in
  original units. The engine uses the worker's `standardized` fit to
  preserve small responses at large offsets. Older snapshots use the
  original-unit coefficients with a precision warning. It samples 33 by 33 fitted means (linear) or
  probabilities (logistic), not prediction bounds. Stay within the data
  support and check held-out error. A fitted boundary is not causal.
- For [story experiments](../story/experiment.mjs), map verified
  `result` records to `{ id: result.revision, x: result.scores.comprehension,
  y: result.scores.transfer }` with `goals: ["max", "max"]`. Use comparable
  protocols only; report missing scores instead of treating them as zero.

## Limits and access

Use unique nonblank IDs and short axis labels with units (maximum 80
characters). Inputs, spans and differences must be finite. Explicit
domains are increasing pairs and must contain every plotted position.
Without domains, points and standalone paths use their extrema; constant
coordinates center on the axis. `width` and `height` default to 640 by 400.

| Input | Limit | Work |
|---|---|---|
| Options | 1-2048; up to 8 Monte Carlo experiments | `O(n log n)` sweep including sort |
| Surface | Rectangular, at least 2 by 2, up to 4096 samples | Linear in samples |
| Trajectory | 1-1024 iterates | Linear in iterates |
| Factors | 1-24 | `O(n log n)` sort |

Storage is linear. Keep dense grids small for repeated layouts. Pin domains
and keep IDs, grid and iterate order stable across
[`CracktroViz.story`](../engine/viz.d.ts) states.
Read values at settled states, not mid-transition. Use the final scene for
reduced motion and print. Visible labels may shorten or hide (option names
only up to ten points). Pair `summary` and mark `label`s with the takeaway
and a reading table of exact values, directions, threshold and exceptions.
Do not rely on color or pointer access alone.

## Primary references

- Kung, Luccio and Preparata (1975), [On Finding the Maxima of a Set of Vectors](https://doi.org/10.1145/321906.321910).
- Markowitz (1952), [Portfolio Selection](https://doi.org/10.1111/j.1540-6261.1952.tb01525.x).
- Box and Wilson (1951), [On the Experimental Attainment of Optimum Conditions](https://doi.org/10.1111/j.2517-6161.1951.tb00067.x).
- Nielson and Hamann (1991), [The Asymptotic Decider](https://doi.org/10.1109/VISUAL.1991.175782).
- Eschenbach (1992), [Spiderplots versus Tornado Diagrams for Sensitivity Analysis](https://www.jstor.org/stable/25061678).
