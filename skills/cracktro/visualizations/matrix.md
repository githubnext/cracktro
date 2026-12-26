---
keywords: CracktroMatrix, heatmap, sparse matrix, adjacency matrix, dependency structure matrix, correlation matrix, distance matrix, hierarchical clustering, dendrogram, matrix reordering
---

# Compare cells and reveal blocks with CracktroMatrix

Use a heatmap to compare values at named row/column intersections, or switch
from arrows to cells to see cycles in a directed network. For a grid of
scatterplots instead, use [CracktroMultivariate](multivariate.md).

Use `await CracktroViz.compute("matrix", config)` in an async hook. The
[typed API](../engine/viz-matrix.d.ts) returns a JSON `CracktroViz.Scene`
plus the data and orders, not a viewer. For slides, pass configs as states of
the [shared visualization engine](../visualization-engines.md) `"matrix"`.

## Change the order, not the measurements

```js
const runs = {
  rows: ["A", "B"], columns: ["Mon", "Tue", "Wed"],
  values: [[3, 0, 2], [-1, null, 4]]
};
const first = await CracktroViz.compute("matrix", runs);
const next = await CracktroViz.compute("matrix", {
  ...runs, order: { rows: ["B", "A"], columns: ["Wed", "Mon", "Tue"] }
});
const halfway = CracktroViz.interpolate(first, next, .5);
```

These examples are synthetic. `kind: "matrix"` (default) accepts rectangular
tables. Other kinds use **one** list, `rows`, for both axes. IDs are unique
nonblank strings within each axis; dense inputs default to `"1"`, `"2"`, etc.
Supply exactly one data representation:

| Input | Meaning |
|---|---|
| `values` | Nonempty rectangular, row-major finite numbers. A generic matrix can mark unknowns with `null` (`?`), distinct from zero. |
| `entries` | Sparse `[rowID, columnID, value]` tuples; omit the weight for 1. Declare `rows` and, for a generic matrix, `columns`. Omitted coordinates mean **zero**. Duplicate or unknown coordinates throw. Generic entries also accept explicit `null`. |
| `vectors` | Raw paired observations or coordinates, one equal-length numeric vector per item. Only for correlation or distance. |

`order` defaults to `"input"`. Each supplied permutation lists every ID on
that axis exactly once. For square kinds, changing rows also changes columns
unless you specify them separately. Read `rowOrder` and `columnOrder` for
display order. `cells` retains the supplied or computed entries; each `id`
keys its mark by row and column, not position. Keep IDs stable between states.

## Cluster comparable profiles

```js
/** @type {CracktroViz.Config<"matrix">} */
const profiles = {
  rows: ["CPU", "Idle", "Queue", "Free"],
  vectors: [[1, 3, 5, 7], [8, 6, 4, 2], [1, 3, 4, 8], [8, 6, 4, 3]],
  order: "cluster"
};
const related = await CracktroViz.compute("matrix", {
  ...profiles, kind: "correlation",
  summary: "Four synthetic samples: CPU tracks Queue, while Idle tracks Free."
});
const apart = await CracktroViz.compute("matrix", { ...profiles, kind: "distance" });
```

`correlation` computes Pearson coefficients across matched components;
`distance` computes Euclidean distances. A constant vector has undefined
correlations, including with itself. Clustering rejects undefined cells
rather than imputing them. Alternatively, pass a **precomputed** symmetric
`values` table: correlations in `[-1, 1]` with diagonal 1, or nonnegative
distances with diagonal 0. These checks do not establish positive
semidefiniteness or the triangle inequality. Neither kind accepts sparse input.

`"cluster"` merges the closest groups using average linkage (mean over all
cross-group pairs). Dissimilarity is `1 - r` for correlation, the given
distance for distance matrices, and Euclidean distance between row profiles
otherwise. Generic tables cluster columns independently; square kinds reuse
the row tree on both axes. `rowTree` and `columnTree` list merges with
`left` and `right` member IDs and `distance`. Branch lengths encode differences
in merge distance, scaled separately per axis. Ties, including differences
within two machine epsilons relative to the current best, favor earlier inputs;
equal-height branches can coincide.
The displayed leaf order is not unique. Scale features deliberately: large
units dominate Euclidean distance, and correlation is not causation.

## Turn links into a dependency structure matrix

```js
/** @type {CracktroViz.Config<"matrix">} */
const links = {
  kind: "dependency", rows: ["UI", "DB", "API", "Cache"],
  entries: [["UI", "API"], ["API", "DB"], ["DB", "Cache"], ["Cache", "DB"]]
};
/** @type {CracktroViz.Config<"matrix">[]} */
const states = [{ ...links, view: "network" }, links, { ...links, order: "blocks" }];
const [arrows, table, grouped] = await Promise.all(states.map(state => CracktroViz.compute("matrix", state)));
```

For `adjacency`, row points to column. For `dependency`, row **depends on**
column. Every nonzero weight is a directed link, even if negative. Provide
both directions for an undirected pair. In `view: "network"` nodes follow
row order around a circle. Each arrow or self-loop has the same ID and
vertex count as its destination cell in `view: "matrix"` (default). Crossings
are not nodes. Show the settled table before reordering: intermediate frames
show correspondence, not new measurements.

`"blocks"` places strongly connected components on the diagonal, sinks first.
Here `blocks` is `[["DB","Cache"],["API"],["UI"]]`: the outlined pair can
reach each other. Singletons are not outlined. These are reachability groups,
not similarity clusters; a single return link can join large blocks.

## Limits and access

- Use positive `width` and `height` (default 640 by 400), up to 1,024 items
  per axis, 80 characters per ID and 16,384 supplied or computed cells.
  Base layout takes time and space linear in axes plus cells. Block discovery
  is linear plus sorting members back into input order.
- Pairwise work for `n` vectors of length `p` costs `O(n²p)` time. Clustering
  allows at most 128 items on either axis and materializes sparse zeros.
  For `n` the larger dimension, allow `O(n³)` time and `O(n²)` storage.
  Precompute or use `CracktroViz.compute("matrix", config)` off the UI thread.
- Blue and orange indicate positive and negative. Intensity increases with
  magnitude up to `maxAbs` (1 for correlations, otherwise the largest absolute
  value). Comparing separately scaled scenes by color alone can mislead.
  Small cells omit text; nonintegers shown in cells use three significant
  digits. Give exact `cells` values in a reading table, explain missing data,
  and set `summary` to the units, direction and finding. Show static endpoints
  for print and reduced motion. See [data stories](../data-stories.md).

## Primary references

- Pearson (1896), [Regression, heredity, and panmixia](https://doi.org/10.1098/rsta.1896.0007).
- Sokal and Michener (1958), [A Statistical Method for Evaluating Systematic Relationships](https://www.biodiversitylibrary.org/part/385476).
- Tarjan (1972), [Depth-First Search and Linear Graph Algorithms](https://doi.org/10.1137/0201010).
- Steward (1981), [The design structure system](https://doi.org/10.1109/TEM.1981.6448589).
- Henry, Fekete and McGuffin (2007), [NodeTrix](https://doi.org/10.1109/TVCG.2007.70582).
