---
keywords: CracktroMultivariate, parallel coordinates, scatterplot matrix, SPLOM, star glyphs, axis normalization, axis reordering, brushing, high-dimensional filtering, projection and inversion
---

# Compare numeric profiles with CracktroMultivariate

Use **parallel coordinates** to follow one row across measures, a **scatterplot
matrix** to check pairs, or **star glyphs** to compare a few profiles side by
side. All three use the same rows, domains and filters.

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
- Hou et al. (2023), [A study of the effect of star glyph parameters on value estimation and comparison](https://doi.org/10.1007/s12650-022-00888-x).
