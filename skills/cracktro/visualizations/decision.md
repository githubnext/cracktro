---
keywords: CracktroDecision, Pareto frontier, trade-offs, response surface, sensitivity, RRT*, spatial search, belief simplex, POMDP, SARSOP bounds
---

# Compare alternatives with CracktroDecision

Use `await CracktroViz.compute("decision", config)` to see which options survive a trade-off,
where a response meets a target, which input changes the outcome most,
how a sampling tree explores space, or how a belief and its value bounds evolve.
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
const responseSurface = await CracktroViz.compute("decision", {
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

## Incremental spatial search (RRT, RRG, RRT*)

```js
const search = await CracktroViz.compute("decision", {
  search: {
    algorithm: "rrt*", bounds: [[0, 10], [0, 10]], start: [1, 5],
    goal: { center: [9, 5], radius: 0.6 }, iterations: 400, stepSize: 1, seed: 1,
    obstacles: [{ id: "wall", kind: "rect", min: [4.5, 3.4], max: [5.5, 6.6] }],
  },
  showDensity: true,
});
```

`search` is exclusive with every other input and returns `view: "search"`.
`await CracktroViz.transform("decision", "spatialSearch", [config])` returns
the data without a scene. The run is deterministic
(Mulberry32 `seed`, default 1), so the same seed with fewer `iterations`
is an earlier state: vary `iterations` to tell the story. 2D and 3D start
vectors are supported; 3D scenes project on x and y and `geometry3D` carries
flat xyz arrays for depth views (2D searches lift z to cost / maximum cost).

- **Geometry is separate from layout.** Node `position` is in domain
  coordinates; scene marks are scaled copies. Obstacles are closed boxes
  (`rect` alias in 2D) and balls (`circle`, `sphere`). Segment tests are
  exact (slab test for boxes, closest point on the segment for balls), so
  thin or zero-thickness walls and tangent contacts are collisions.
- **Stable identities.** Nodes are `n0` (root), `n1`, ... in insertion
  order. Tree edges are `edge:<child>` with `topology` set to the parent
  mark's node ID; RRG edges are undirected `edge:<a>:<b>`.
- **Steer** moves at most `stepSize` toward a sample (goal-biased with
  probability `goalBias`). **RRT** attaches to the nearest vertex when the
  edge is free. **RRG** adds every free edge to `Near(x)` (or the nearest
  vertex when empty) and relaxes shortest-path costs from the root.
  **RRT\*** chooses the free parent in `Near ∪ {nearest}` minimizing
  `cost(parent) + dist` (ties by node index), then rewires `y` in `Near`
  when `cost(new) + dist + 1e-12 < cost(y)`, the edge is free and `y` is not an
  ancestor of the new vertex. Descendant costs are updated, so every
  `cost` equals its parent's cost plus the edge length at every step.
- **Near radius** is `r_n = min{(gamma / zeta_d * ln n / n)^(1/d), stepSize}`
  with `zeta_2 = pi`, `zeta_3 = 4 pi / 3` and `n` the vertex count before
  insertion. `gamma` defaults to `2^d (1 + 1/d) * volume(bounds)`, a valid
  (conservative, since obstacles only shrink the free volume) value for the
  Karaman and Frazzoli condition.
- **Rewiring is a relationship change.** `rewires` lists
  `{ step, nodeId, fromParent, toParent, oldCost, newCost }`; scenes draw
  those edges apart from ordinary tree edges.
- **Goal extraction.** `bestPath` is the path from `n0` to the
  lowest-`cost` node inside the goal circle (ties by node index); `bestCost`
  and `bestPath` are `null` and `[]` until one exists. `costHistory` records
  the best cost per iteration.
- **Trace and milestones.** `trace[0]` is `initial`; then one record per
  iteration with kind `failure`, `discovery`, `feasible` (first goal
  path), `rewire` or `improvement`, plus a final `convergence`.
  `milestones.states` carries node and edge snapshots, the latest
  `candidate`, `rewired` IDs, `bestPath`, `bestCost` and `explanation`.
- `rejected` records blocked connect, parent and rewire edges (capped at
  4096 with the full count in `stats`). `density` counts vertices on a
  `densityGrid` square grid (row zero has the smallest y).
- Limits: 1-2500 iterations, at most 256 obstacles, `densityGrid` 4-64,
  `maxMilestones` 2-64. Sampling is not an optimality or runtime claim:
  an RRT* run converges only asymptotically.

## Belief simplex and POMDP decisions

Keep these concepts distinct in names and visuals: the **hidden world
state** (never observed), **observed evidence** (action and observation),
the **belief distribution** over states, the **value estimate** (lower and
upper bounds), the **policy** (the action of the best lower-bound alpha
plane) and the **solver search state** (reachable versus explored beliefs).

This synthetic three-state model keeps the hidden state fixed. Listening
updates the belief without changing the world.

```js
const states = ["left", "center", "right"];
const belief = [0.2, 0.3, 0.5];
const model = {
  states, actions: ["listen"], observations: ["hear-left", "hear-right"],
  transitions: { listen: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  observationProbs: { listen: [[0.8, 0.2], [0.5, 0.5], [0.2, 0.8]] },
  rewards: { listen: [-1, -1, -1] }, discount: 0.5,
};
const bounds = {
  alphas: [{ id: "always-listen", action: "listen", values: [-2, -2, -2] }],
  corners: [0, 0, 0], belief, model, resolution: 16,
};
const beliefSearchConfig = { model, initialBelief: belief };
const p = await CracktroViz.transform("decision", "simplexProject", [belief]);
const q = await CracktroViz.transform("decision", "simplexInvert", [p.point]);
const u = await CracktroViz.transform("decision", "beliefUpdate", [model, belief, "listen", "hear-left", "left"]);
const b = await CracktroViz.transform("decision", "beliefBounds", [bounds]);
const log = await CracktroViz.transform("decision", "beliefSearch", [{
  recorded: [{ time: 0, lowerBound: -2, upperBound: 0 }], // example solver row
}]);
const demo = await CracktroViz.transform("decision", "beliefSearch", [beliefSearchConfig]);
const scene = await CracktroViz.compute("decision", {
  simplex: { states, belief, hiddenState: "left", bounds, search: beliefSearchConfig },
});
```

- `simplexProject` validates a three-state belief (entries at least -1e-9,
  sum within 1e-6 of one; throws otherwise), normalizes it, projects it to
  a triangle (default vertices fit the 640 by 400 view) and reports Shannon
  entropy in bits (at most `log2(3)`). `simplexInvert` recovers raw
  barycentric coordinates and whether the point is `inside`.
- `beliefUpdate(model, belief, action, observation, hiddenState?)` applies
  `b'(s') = Z(a, s', o) sum_s T(s, a, s') b(s) / p(o | b, a)`. Models hold
  `states`, `actions`, `observations`, `transitions[a][s][s']`,
  `observationProbs[a][s'][o]`, optional `rewards[a][s]` and `discount`.
  An observation with probability at most 1e-15 returns `impossible: true`,
  `observationProb: 0` and `posterior: null`. `hiddenState` is echoed and
  never affects the belief.
- `beliefBounds` evaluates `V_L(b) = max alpha . b` and the sawtooth upper
  bound `V_U(b) = min{b . corners, b . corners + phi (u_k - b_k . corners)}`
  with `phi = min over b_k(i) > 0 of b(i) / b_k(i)` (Kurniawati, Hsu and Lee
  2008). With a `model` and discount it backs up one-step action bounds and
  returns per-observation `probability`, `nextBelief`, `gap` and
  `weightedGap`. Pruning is strict: action `a` is pruned only when
  `Q_U(b, a) < Q_L(b, a') - 1e-12`, so ties are kept. `resolution` (4-40)
  adds a `policyGrid` of policy regions and bound gaps. `consistent` is false
  if any evaluated `V_L` exceeds `V_U`.
- `beliefSearch({ recorded })` takes rows `{ time, lowerBound, upperBound,
  alphas?, beliefs?, ... }` copied from a solver log such as the
  [AdaCompNUS/sarsop](https://github.com/AdaCompNUS/sarsop) output; no
  SARSOP runtime is needed. It validates `lowerBound <= upperBound`, adds
  gaps and gap-based `milestones`.
- `beliefSearch({ model, initialBelief })` is an **illustrative
  point-based belief tree**, labeled `kind: "illustrative-point-based"` with
  `implementsSarsop: false`. It expands optimistic actions and the
  observation of largest weighted gap, backs up alpha vectors and tightens
  upper points, and marks reachable (all children of explored nodes) and
  explored beliefs. It is not the complete SARSOP algorithm: it has no
  entropy-binning predictor, clustering or successive approximation of
  the reachable space. Do not present it as one.
- `simplex` scenes (`view: "simplex"`) accept exactly three states, an
  optional `belief`, `trajectory`, `hiddenState` ring, policy `bounds` and
  an illustrative `search`. Dot size is the bound gap and color is the
  policy action; hollow belief nodes are reachable, filled ones explored.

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
- Karaman and Frazzoli (2011), [Sampling-based Algorithms for Optimal Motion Planning](https://doi.org/10.1177/0278364911406761); RSS 2010 version: [Incremental Sampling-based Algorithms for Optimal Motion Planning](https://doi.org/10.15607/RSS.2010.VI.034).
- Kurniawati, Hsu and Lee (2008), [SARSOP: Efficient Point-Based POMDP Planning by Approximating Optimally Reachable Belief Spaces](https://doi.org/10.15607/RSS.2008.IV.009).
- Eschenbach (1992), [Spiderplots versus Tornado Diagrams for Sensitivity Analysis](https://www.jstor.org/stable/25061678).
