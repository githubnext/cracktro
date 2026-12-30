---
keywords: CracktroPlot, scales and axes, histogram, violin plot, ridgeline, uncertainty band, k-Shape, shape-based distance, cross-correlation, dynamic time warping
---

# Plot samples, intervals and distributions with CracktroPlot

The page's `plot.js` still supplies only [linear rendering coordinates](../data-story-apis.md).
For offline analysis in Node, `import plot from "./engine/viz-plot.js"` exposes
the [worker algorithms](../engine/viz-plot.d.ts). For a deck use the
[shared adapter](../visualization-engines.md): `CracktroViz.compute("plot", config)`
calculates in a worker and `CracktroViz.story("plot", { el, host, states })`
adds presenter steps. A layout is data, not a DOM tree.

## Choose a scale

Use `CracktroViz.transform("plot", operation, args)` in an async hook.
Request all positions for an axis together. The worker returns data rather
than scale functions.

```js
const extent = await CracktroViz.transform("plot", "domain", [[3, 9, 14], { zero: true, nice: true }]);
const x = await CracktroViz.transform("plot", "scale", [
  { kind: "linear", domain: extent, range: [52, 600], values: [9], axis: { at: 350 } }
]);
const y = await CracktroViz.transform("plot", "scale", [
  { kind: "log", domain: [1, 1000], range: [350, 20], values: [100], axis: { orientation: "left", at: 52 } }
]);
const dot = await CracktroViz.transform("plot", "dot", ["job-23", [x.positions[0], y.positions[0]], 6]);
const scene = { width: 640, height: 400,
  summary: "The job handled 100 files in 9 seconds. The file count axis is logarithmic.",
  marks: [...x.marks, ...y.marks, dot] };
```

`domain(values)` takes the finite extent; a constant gets 5% padding
(one unit at zero). `zero` includes zero, `nice` rounds outward. Use zero
for bar lengths; log scales cannot include it. A continuous scale takes
two distinct domain endpoints and a range (default `[0,1]`). Reverse the
range for y up. `values` project to `positions`, extrapolating outside the
domain. Supply `invert: [pixel, ...]` to recover `inverted` data values from
a nonzero continuous range. Pin domains when comparing states.

| Scale | Interpretation |
|---|---|
| `linear` | Equal differences take equal space. |
| `log` | Positive data, `base` above one (default 10). Equal ratios take equal space. |
| `symlog` | Signed `log1p(abs(x)/constant)`, linear near zero. State the positive `constant` (default 1). |
| `power` | Raise the magnitude to a positive `exponent` (default 2) and restore the sign. Use `0.5` for a square root. |
| `temporal` | Epoch milliseconds. Fixed UTC durations, **not** calendar months or local time. |
| `ordinal`, `categorical` | Unique string or numeric keys in `domain`; ordinal cycles through `range`. Unknown keys throw. Categorical requires distinct `colors`, six by default. |
| `band`, `point` | Position is the lesser edge; add `bandwidth` for the other. Inner gap is `padding` (default 0) times `step`. A point is a zero-width band. |
| `sequential`, `diverging` | Two or three domain values respectively. Clamped `#rrggbb` `colors` interpolate in sRGB, not perceptually uniform. Use a meaningful center and three colors for divergence. |

Positional scales return `ticks` in transformed space. `axis: { intervals: n }`
requests `n` equal intervals including both endpoints (1-1,000) for continuous
scales. Band ticks sit at centers. Supply `axis: {}` for automatic line and
text `marks`; `orientation` is
`bottom`, `top`, `left` or `right`; `at` is the perpendicular position.
Give repeated axes distinct `id`s. Budget margins for labels, especially
UTC strings. Reduce ticks or supply your own labels rather than overlap.

`await CracktroViz.transform("plot", "coordinates", [{ kind: "polar", origin: [cx,cy] }, points])`
projects nonnegative radius and radians clockwise from positive x on screen.
For Cartesian points use `{ kind: "cartesian", x, y }` with two continuous
scale specifications. Pass `true` after `points` for the inverse. Polar angle
at the center is not meaningful.

The remaining operations below use `transform("plot", name, [arg1, ...])`.
`dot(id, point, r)`,
`line(id, points)`, `area(id, top, bottom)`, `rectangle(id, corner, opposite)`
and `interval(id, start, end)` use **projected** points. Supply both area
boundaries in the same order. `placeLabels(labels, { width,height,gap })`
tries right, left, above and below each anchor in priority order. Supply
measured `{id,x,y,width,height}` boxes. Use `placed` top-left corners and
provide another reading for IDs in `hidden`.

## One experiment, multiple readings

Synthetic trial times in milliseconds. `id` identifies a trial, not its rank.
Keep the same domain when changing encodings.

```js
const data = [32, 36, 36, 40, 35, 41, 52, 58].map((value, i) =>
  ({ id: `run-${i}`, group: i < 4 ? "Warm" : "Cold", value }));
/** @satisfies {CracktroViz.Config<"plot">} */
const sample = { data, domain: [20, 70] };
const histogram = await CracktroViz.compute("plot", { ...sample, bins: 10 });
const violin = await CracktroViz.compute("plot", { ...sample, view: "violin", bandwidth: 4 });
const swarm = await CracktroViz.compute("plot", { ...sample, view: "beeswarm", radius: 5 });
const ridges = await CracktroViz.compute("plot", { ...sample, view: "ridgeline", bandwidth: 4 });
const panels = await CracktroViz.compute("plot", { ...sample, view: "small-multiples", columns: 2, bins: 10 });
const cumulative = await CracktroViz.compute("plot", { ...sample, view: "ecdf" });
```

- Start with **histogram** counts. `bin(values, n, bounds)` uses equal
  widths, includes the left edge and excludes the right except in the last
  bin. Out-of-domain samples throw. Change the width to challenge a peak.
  **Small multiples** facet by `group`, sharing bin edges and the count scale.
  Larger groups can have higher counts even with the same distribution.
- **Violin** mirrors the estimated density, not raw counts or confidence.
  **Ridgeline** stacks group traces vertically with a common density scale.
  `kde(values, samples, bandwidth)` averages normalized Gaussian kernels;
  the bandwidth is in data units. Layout uses 81 sample positions and
  defaults to one twentieth of the domain span. Tails are clipped, not
  renormalized. Smoothing eight trials is illustrative, not evidence of modes.
- **Beeswarm** keeps x exact and finds nonoverlapping vertical offsets;
  y has no measurement meaning. Crowding throws instead of dropping points.
  Compare it with **ECDF**: `ecdf(values)` combines ties and reports the
  fraction at or below each value. `quantile(values,p)` uses nearest rank,
  matching [Sim](../simulator-statistics.md); pass `"linear"` as the third
  argument to interpolate at zero-based index `p*(n-1)`. Name the method.

## Uncertainty and grouping

```js
const band = await CracktroViz.compute("plot", { view: "uncertainty", domain: [0, 80], data: [
  { id: "v1", x: 1, value: 40, low: 32, high: 48 },
  { id: "v2", x: 2, value: 35, low: 29, high: 41 },
  { id: "v3", x: 3, value: 31, low: 27, high: 39 }
] });
```

The band connects **supplied** bounds at distinct numeric x values, sorted
by x. `domain` pins y and must contain all bounds. Give at least two rows
with `low <= value <= high`. State whether this is a range, prediction or
confidence interval, how it was calculated and the population covered.
Overlap alone is not a significance test.

`group(rows,key)` preserves first occurrence; `facet(rows,key,{width,height,columns,gap})`
adds row-major panel bounds. `stack(rows,keys)` returns each layer's
`key,value,start,end` in key order, accumulating positives and negatives
separately from zero per row. Only the selected keys must exist and be
numeric; a row can still carry a string `id` or other metadata.
Don't stack quantities with different units
or turn missing values into zeros.

## Shift and warp time series

k-Shape asks whether two series have the same **shape** up to a time shift.
Each step is a separate, inspectable function in Node (`import plot from
"./engine/viz-plot.js"`); only the view runs through `CracktroViz.compute`.
Series are finite numbers. `null`, `undefined`, `NaN` and infinities throw;
nothing is imputed.

1. **Normalize.** `zscore(values, { ddof })` returns `{ values, mean, sd,
   constant }` (2-16,384 points, `ddof` 1 by default). A constant series
   (`sd <= 1e-12`) becomes zeros with `constant: true`, never `NaN`.
2. **Cross-correlate.** `crossCorrelation(a, b, { normalization, lengthPolicy })`
   computes `R_l = sum_t a[t] * b[t - l]` for lags `-(m-1)..m-1` by FFT in
   `O(m log m)` (at most 4,096 points). `normalization` is `"coefficient"`
   (`NCC_c = R_l / sqrt(R_0(a,a) R_0(b,b))`, default), `"biased"` (`/ m`),
   `"unbiased"` (`/ (m - |l|)`) or `"none"`. The result has `lags`, `values`,
   `bestLag`, `maxCorrelation` and `sbd = 1 - max NCC_c` in `[0, 2]`.
   If `b[t + s] = a[t]` (b delayed by `s`), `bestLag` is `-s`: shifting `b`
   right by `bestLag` aligns it onto `a`. Ties within `1e-12` take the
   smallest `|lag|`, then the negative lag. Two zero-norm series have SBD 0
   (`1` at lag 0); one zero-norm series gives SBD 1; both report
   `constant: true`.
3. **Align.** `alignSeries(reference, candidate, { method, normalize, window,
   lengthPolicy, includeMatrix })` returns `lag`, `aligned`, matched `pairs`
   of `[referenceIndex, candidateIndex]` and `distance`. Inputs are never
   modified; `reference` and `candidate` echo what was compared.

| `method` | Allows | Distance |
|---|---|---|
| `"sbd"` (default) | One **global** shift, zero-padded. The whole series moves rigidly. | SBD. Invariant to shift, offset and (positive) scale after `normalize`. |
| `"euclidean"` | None: lockstep pairs. | `sqrt(sum (x_i - y_i)^2)`. |
| `"dtw"` | **Local** nonlinear warping along a monotone path (Sakoe and Chiba band `window`, default `m - 1`; 0 is lockstep). | `sqrt` of the minimum cumulative squared cost. At most 512 points; `includeMatrix` adds the cost matrix (at most 128 points, `null` outside the band). Path ties prefer diagonal, then reference-only, then candidate-only steps. |

   k-Shape's alignment is the rigid SBD shift. DTW can bend one part of a
   series without moving the rest, so it can match shapes SBD cannot, and it
   can also hide real timing differences. Show both when the choice matters.
   Unequal lengths throw `RangeError` unless `lengthPolicy` is `"pad"` (zero
   pad on the right) or `"resample"` (linear to the longer length).
4. **Extract the centroid.** `shapeCentroid(series, { reference, normalize })`
   aligns each member onto `reference` by SBD, then takes the dominant
   eigenvector of `Q'SQ` (`S = sum x x'`, `Q = I - 11'/m`; at most 512 equal
   length series of 2-256 points) with cyclic Jacobi rotations. The centroid is
   z-normalized and oriented to the sign with smaller total squared distance to
   the members (ties: first nonzero entry positive). All-constant input is
   `degenerate: true` with a zero centroid. `arithmeticMean` is the **naive**
   elementwise mean of the normalized members with no alignment, so you can
   show it flatten shifted pulses that the centroid preserves. Also returned:
   `lags`, `aligned`, per-member `residuals` and `spread` (`alignedMean` +/- 1
   population SD per time point).
5. **Cluster.** `kShape(rows, { k, seed, maxIterations, lengthPolicy })`
   takes `{ id, values }` rows (at most 512, `k` at most 16) and alternates
   centroid extraction with nearest-centroid SBD assignment. A seeded LCG picks
   the first seed row; farthest-first SBD seeding picks the rest, so seeds start
   in distinct clusters. Ties keep a member's current cluster, then take the
   lowest cluster index. A cluster that empties takes the farthest member of a
   larger cluster, logged in `reassignedEmpty`. Rows are normalized first;
   constant rows are listed in `constant`. `history` records each
   `{ iteration, kind, objective, changed, assignments }` (the objective is the
   sum of SBDs to assigned centroids), and `milestones` condenses it with
   `CracktroViz.milestones`, so transitions and convergence can be stepped
   through. `outliers` flag members whose SBD exceeds `q3 + 1.5 * iqr` of their
   cluster (clusters of two or three use the largest other distance); `alignments`
   hold each member's lag, aligned values and residual against its centroid.
   Seeded results are deterministic but depend on the seed; compare seeds
   before drawing conclusions.

```js
const seriesPanels = await CracktroViz.compute("plot", {
  view: "series", align: "sbd", columns: 2,
  series: [
    { id: "a1", group: "A", values: [0, 1, 2, 1, 0, 0] },
    { id: "a2", group: "A", values: [0, 0, 1, 2, 1, 0] },
    { id: "b1", group: "B", values: [0, 1, 1, 1, 0, 0] },
    { id: "b2", group: "B", values: [0, 0, 1, 1, 1, 0] }
  ]
});
```

`view: "series"` draws one polyline per series with stable ids `series:<id>`,
a `group:<key>` label per panel and a `centroid:<key>` line when
`align: "sbd"`. Without `group` all series share one panel; with it every row
needs a `group` and panels are faceted. `align` is `"none"` (raw), `"zscore"`
(standardized per series) or `"sbd"` (standardized, then shifted onto the panel's
shape centroid; panel series need equal length, at most 256 points). `role`
(`member`, `centroid`, `outlier`) sets each mark's `group` for styling. Raw
and standardized panels need separate scenes because they have different units.
Name the alignment method, the normalization and the seed in `summary`.

Note: SBD is not a metric (it can violate the triangle inequality), and
zero-padded shifts cannot match truncated series exactly. Cluster counts of 2-3
members make outlier fences weak.

## Limits and access

Layout accepts 1-100,000 rows, at least 160 by 100 units. Summary quantiles
and ECDF sort in `O(n log n)` time; bins, grouping and stacks take linear
time in input plus output. At most 1,000 bins, 10,000 bars and 10 million
KDE sample pairs. Beeswarm sorts nearby intervals (`O(n*n log n)` worst
case), radius at most 20; label checks are quadratic. Each caps at 2,000
items. Prefer aggregation to thousands of SVG nodes. Add axis units, sample
sizes, a visible conclusion and a table or textual comparison. Use shapes
as well as color; the settled view must work without motion or hover.

## Primary references

- Parzen (1962), [On Estimation of a Probability Density Function and Mode](https://doi.org/10.1214/aoms/1177704472).
- Hyndman and Fan (1996), [Sample Quantiles in Statistical Packages](https://doi.org/10.1080/00031305.1996.10473566).
- Hintze and Nelson (1998), [Violin Plots: A Box Plot-Density Trace Synergism](https://doi.org/10.1080/00031305.1998.10480559). Here only the mirrored density is drawn, not an inner box plot.
- Paparrizos and Gravano (2015), [k-Shape: Efficient and Accurate Clustering of Time Series](https://doi.org/10.1145/2723372.2737793), with the [reference implementation](https://github.com/thedatumorg/kshape-python).
- Sakoe and Chiba (1978), [Dynamic programming algorithm optimization for spoken word recognition](https://doi.org/10.1109/TASSP.1978.1163055).
- See also the [D3 scale conventions](https://d3js.org/d3-scale) for comparison. These helpers neither require D3 nor implement its complete API.
