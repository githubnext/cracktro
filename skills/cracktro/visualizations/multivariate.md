---
keywords: CracktroMultivariate, parallel coordinates, scatterplot matrix, SPLOM, star glyphs, axis reordering, brushing, marginal distributions, conditional probability tables, PrivBayes
---

# Compare numeric profiles with CracktroMultivariate

Use **parallel coordinates** to follow one row across measures, a **scatterplot
matrix** to check pairs, or **star glyphs** to compare a few profiles side by
side. All three use the same rows, domains and filters. For *categorical*
attributes, [factorize the joint distribution](#discrete-distributions-and-bayesian-networks)
into marginals, conditional tables and a dependency graph instead.

Use `await CracktroViz.compute("multivariate", config)` in an async hook.
The [worker](../visualization-engines.md) returns a [typed](../engine/viz-multivariate.d.ts)
`CracktroViz.Scene` with plain JSON data, not a viewer. It does not mutate
the input or need a DOM.

## One table, three views

These runs are **synthetic**. Each row gives latency in ms, cost in USD/hour
and throughput in jobs/second.

```js
const runs = {
  axes: ["ms", "cost", "jobs"],
  rows: [
    { id: "A", values: { ms: 25, cost: 8, jobs: 70 } },
    { id: "B", values: { ms: 60, cost: 5, jobs: 95 } },
    { id: "C", values: { ms: 90, cost: 3, jobs: 80 } },
    { id: "D", values: { ms: 40, cost: 6, jobs: 55 } },
  ],
};
const lines = await CracktroViz.compute("multivariate", runs);
const pairs = await CracktroViz.compute("multivariate", { ...runs, view: "matrix" });
const stars = await CracktroViz.compute("multivariate", { ...runs, view: "glyphs" });
```

To compare runs within two budgets, reverse the latency axis, put it beside
throughput and brush **in data units**. Both B and D qualify, including the
endpoints. Reading a position back uses the same axis and range as drawing it.

```js
/** @type {CracktroViz.Config<"multivariate">} */
const budget = {
  ...runs,
  axes: [
    { id: "ms", label: "Latency (ms)", domain: [100, 0] },
    { id: "cost", label: "USD/h", domain: [0, 10] },
    { id: "jobs", label: "Jobs/s", domain: [0, 100] },
  ],
  order: ["cost", "jobs", "ms"],
  filters: { ms: [0, 60], cost: [0, 6] },
};
const focus = await CracktroViz.compute("multivariate", budget);
if (focus.view === "parallel") {
  const latency = focus.axes[2];
  const y = await CracktroViz.transform("multivariate", "project", [latency, 40, focus.yRange]);
  const ms = await CracktroViz.transform("multivariate", "invert", [latency, y, focus.yRange]); // approximately 40
}
```

## Scales and selection

- Use distinct nonempty string IDs within `axes` and within `rows`. Both
  accept a display `label` (default: ID). Supply every declared value as a
  finite number in `row.values`; no imputation or string conversion. Extra
  fields are ignored. `order` must list every axis ID exactly once.
- Each axis maps its first domain endpoint to 0 and its second to 1.
  [Plot](plot.md) infers the full column's min and max before filtering;
  a constant column gets padding so it plots at the midpoint. Explicit endpoints
  must differ, have a finite span and include **all** rows. Pin them across
  snapshots; reversing them changes direction, not the meaning of a filter.
- `filters` intersects inclusive `[low, high]` intervals by axis ID. Use
  `[v, v]` for an exact match; omit a filter to clear it. Invert both ends of
  a drag in viewBox units, then put the smaller value first. `project` and
  `invert` default to `[0, 1]`, extrapolate outside the interval and only
  invert a nonzero range. They recover one axis value, not omitted dimensions.
  Pass the returned axis with its `observations` to snap a coincident
  brush endpoint to the plotted data value. Literal filters stay exact.
- `total` counts input rows. `rows` contains only matches, in input order;
  `values` and `normalized` follow the returned `axes` order. Zero matches
  is valid. Use row IDs to link views. Data marks carry the row ID as
  `group`; their keys use IDs, not screen positions or array indices.
  Use `CracktroViz.select(focus, { group: "B" })` to select just a row.
  During reordering each profile vertex follows the dot for its axis ID.
  In the [laboratory](examples/deck.js), the **Trace pool C** checkbox
  outlines `[data-viz-group="C"]` through reordering and pair projections
  without recomputing the layout.

| `view` | Reading and inversion |
|---|---|
| `parallel` (default) | One polyline per row. Each `axis.x` locates an axis. Pass the common `yRange` (bottom to top) to `invert`. Crossings depend on order and direction; slopes are not rates. |
| `matrix` | Diagonal labels give domains. Off diagonal, invert x with the column axis and its `xRange`, y with the row axis and its `yRange`. Mirrored panels repeat observations. Overlap can hide duplicates and pairwise plots can miss higher-order effects. |
| `glyphs` | One star per row, clockwise from the top. `axis.angle` is in radians from positive x. Invert the distance from `row.center` along a spoke with `[0, radius]`. Filtering repacks the grid. Compare spoke lengths, not polygon areas: changing the order alone can change the area. |

## Discrete distributions and Bayesian networks

Use these transforms when rows hold **discrete** attributes and the question
is how a joint table factorizes into smaller conditional tables, and how
noise and sampling change what survives. They are pure and deterministic, and
need no DOM. Call them with `CracktroViz.transform("multivariate", method, args)`.
Every example below is **synthetic** and illustrative.

| Method | Returns |
|---|---|
| `marginal(data, attributes)` | Exact joint or marginal counts and probabilities over 1–12 attributes, in Cartesian domain order (first attribute most significant). |
| `conditional(data, child, parents?)` | Exact Pr[child ∣ parents]. A parent configuration with no rows is marked `unobserved` and shown uniform. |
| `scoreParents(data, child, sets, options?)` | Per candidate parent set: mutual information in bits, the PrivBayes `F` surrogate (binary child only), the `rScore` L1 dependence, and sensitivities. `epsilon` adds exponential-mechanism selection probabilities. |
| `factorize(domainsOrData, { dag?, n?, epsilon?, theta? })` | Topological `order`, joint versus network cell counts, per-table `shareOfNetwork`, and the Lemma 3 `chosenK` when `n` and `epsilon` are given. |
| `perturbMarginals(data, dag, { epsilon, seed?, k? })` | Seeded Laplace noise on the network's marginals, clipped, renormalized and turned into noisy conditional tables. |
| `sampleNetwork(modelOrCpts, { count, seed? })` | `syn-1` … `syn-count` drawn parent-first, plus a `dataset` that `CracktroSim.population` accepts. |
| `variationDistance(a, b)` | Total variation distance and `l1 = 2 * tvd` on aligned probability arrays or marginals. |
| `compareStages(data, dag, { epsilon, count?, seed?, queryAttributes? })` | Original → exact network → perturbed → sampled, with the mean marginal TVD added at each stage. |

```js
const people = {
  attributes: ["age", "income", "owns"],
  rows: [
    { id: "p1", values: { age: "young", income: "low", owns: false } },
    { id: "p2", values: { age: "young", income: "low", owns: false } },
    { id: "p3", values: { age: "old", income: "high", owns: true } },
    { id: "p4", values: { age: "old", income: "low", owns: true } },
  ],
};
const dag = [
  { attribute: "age", parents: [] },
  { attribute: "income", parents: ["age"] },
  { attribute: "owns", parents: ["age"] },
];
const joint = await CracktroViz.transform("multivariate", "marginal", [people, ["age", "income"]]);
const owns = await CracktroViz.transform("multivariate", "conditional", [people, "owns", ["age"]]);
const stages = await CracktroViz.transform("multivariate", "compareStages", [people, dag, { epsilon: 1, count: 200, seed: 7 }]);
// stages.approximationError, perturbationError, samplingError, totalError
```

`data` is either discrete row records (`{ attributes?, domains?, rows }`) or a
`CracktroSim` Dataset (`{ columns }`; a column named by `individual` is an
identifier). Pass explicit `domains` to keep values the rows never use, so empty
cells stay visible. Keep the same attribute names in the table, the DAG, each
conditional table and the sampled population so a view can follow one
attribute through every stage.

### Read them honestly

- **Dependency is not causality.** Mutual information, `F` and `rScore` measure
  statistical dependence. Results carry `relationship: "statistical-dependency"`
  and `causal: false`. An arrow in a Bayesian network records a modelling choice
  of factorization order; reversing it can describe the same joint. Use the
  [causal engine](../engine/runtime.d.ts) with an explicit intervention
  model when you mean effects.
- **Label synthetic data.** `sampleNetwork` rows come from a fitted model, not
  from people. Keep the `syn-` IDs and a visible "synthetic" label.
- **Noise here is illustrative.** `perturbMarginals` and `expMechanism*`
  follow the *shape* of PrivBayes (Laplace scale `4(d - k) / (n * epsilon)`,
  exponential-mechanism `Delta = 2(d - 1) * S / epsilon`) with a seeded,
  non-cryptographic generator. Results carry
  `guarantee: "illustrative-educational-only"`. Do not say the output is
  differentially private, report `epsilon` as a deployed budget or release real
  records. That needs a vetted implementation, secure randomness and a privacy
  audit. Scoring parents on the data and then reusing the same data for the
  tables spends budget this demonstration does not account for.
- **Sensitivity.** `sensitivityMode` defaults to `"binary"` when the child or
  the joint parent domain has two values; use `"general"` otherwise. `F` is
  exact (not a bound) and `null` for a non-binary child; use `rScore` or
  mutual information there.
- **Error stages are cumulative but not additive.** `approximationError`
  compares the exact network with the original, `perturbationError` the noisy
  with the exact network, and `samplingError` the finite sample with the noisy
  model. `totalError` compares the final sample with the original, so it is at
  most their sum. Total variation distance is a metric, not a measure of
  downstream usefulness; check the task you care about.

### Limits

Missing values are rejected, not imputed. Tables take at most 10,000 rows and
32 attributes; each materialized table at most 65,536 cells. `marginal` takes
1–12 attributes; `scoreParents` at most 1,000 candidate sets; `sampleNetwork`
1–10,000 individuals. `compareStages` builds the full joint (65,536 cells or
fewer) and, by default, every 1- and 2-way marginal, so pass `queryAttributes`
for wide tables. Scoring one 12-parent set over 10,000 rows takes well under a
second. Show a reading table with counts beside every heat map: a conditional
table with few supporting rows is noisy even before noise is added.

## Limits and access

Use 2–64 axes (at least 3 for glyphs), 1–10,000 rows and positive finite
`width` and `height` (default 640 by 400). For `n` rows, `d` axes and `k`
matches, preparation costs `O(n*d)` time and space. Parallel and glyph
geometry cost `O((k+1)*d)`; the full matrix costs `O((k+1)*d*d)`. Layout
rejects more than 50,000 marks before drawing. Filter rows or choose fewer
axes rather than silently sampling. These are computation limits, not
legibility targets.

Use short labels with units. `summary` gives the view, row count, domains and
active bounds; add the finding and a reading table with raw values and row
names. Do not rely on color: up to six input rows get distinct colors; larger
tables share one. Offer keyboard-operable filters and reset, not just dragging.
Use the settled scene for print and reduced motion. See [data stories](../data-stories.md).

## Primary references

- Inselberg (1985), [The plane with parallel coordinates](https://doi.org/10.1007/BF01898350).
- Becker and Cleveland (1987), [Brushing Scatterplots](https://doi.org/10.2307/1269768).
- Zhang, Cormode, Procopiuc, Srivastava and Xiao (2014), [PrivBayes: Private Data Release via Bayesian Networks](https://doi.org/10.1145/2588555.2588573), *ACM SIGMOD*, pp. 1423–1434.
- Hou et al. (2023), [A study of the effect of star glyph parameters on value estimation and comparison](https://doi.org/10.1007/s12650-022-00888-x).
