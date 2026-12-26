---
keywords: CracktroPlot, scales and axes, histogram, violin plot, beeswarm, ridgeline, uncertainty band, small multiples, ECDF, kernel density
---

# Plot samples, intervals and distributions with CracktroPlot

Use `plot.js` alone for [shared coordinates](../data-story-apis.md) or a
small layout. In Node, `require("./engine/plot.js")` has the same
[typed API](../engine/plot.d.ts). For a deck use the
[shared adapter](../visualization-engines.md): `CracktroViz.compute("plot", config)`
calculates in a worker and `CracktroViz.story("plot", { el, host, states })`
adds presenter steps. A layout is data, not a DOM tree.

## Choose a scale

```js
const P = CracktroPlot;
const x = P.linear(P.domain([3, 9, 14], { zero: true, nice: true }), [52, 600]);
const y = P.log([1, 1000], [350, 20]);
const frame = P.cartesian(x, y);
const p = frame.project([9, 100]);
const [time, size] = frame.invert(p);
const scene = { width: 640, height: 400,
  summary: "The job handled 100 files in 9 seconds. The file count axis is logarithmic.",
  marks: [...P.axis(x, { at: 350 }), ...P.axis(y, { orientation: "left", at: 52 }),
    P.dot("job-23", p, 6)] };
```

`domain(values)` takes the finite extent; a constant gets 5% padding
(one unit at zero). `zero` includes zero, `nice` rounds outward. Use zero
for bar lengths; log scales cannot include it. A continuous scale takes
two distinct domain endpoints and a range (default `[0,1]`). Reverse the
range for y up. `position` extrapolates, `invert` reverses a nonzero range,
`reference(v)` gives `{value, position}`. Pin domains when comparing states.

| Scale | Interpretation |
|---|---|
| `linear(domain, range)` | Equal differences take equal space. |
| `log(domain, range, base=10)` | Positive data, base above one. Equal ratios take equal space. |
| `symlog(domain, range, constant=1)` | Signed `log1p(abs(x)/constant)`, linear near zero. State the positive constant. |
| `power(domain, range, exponent=2)` | Raise the magnitude to a positive power and restore the sign. Use exponent `0.5` for a square root. |
| `temporal(domain, range)` | Dates or epoch milliseconds. Ticks and inverses return milliseconds. Fixed UTC durations, **not** calendar months or local time. |
| `ordinal(keys, values)` | Unique string or numeric keys; cycles through values. Unknown keys throw. `categorical(keys, colors)` requires distinct colors, six by default. |
| `band(keys, range, padding=0)` | `position` gives the lesser edge; add `bandwidth` for the other. Inner gap is `padding` times `step`. `point` is a zero-width band. |
| `sequential([low,high], colors)` and `diverging([low,center,high], colors)` | Clamped `#rrggbb` ramps, interpolated in sRGB, not perceptually uniform. Use a meaningful center and three colors for divergence. |

`ticks()` chooses convenient positions in transformed space. `ticks(n)`
requests `n` equal intervals including both endpoints (1-1,000). Band ticks
sit at centers. `axis` returns line and text marks; `orientation` is
`bottom`, `top`, `left` or `right`; `at` is the perpendicular position.
Give repeated axes distinct `id`s. Budget margins for labels, especially
UTC strings. Reduce ticks or supply your own labels rather than overlap.

`polar([cx,cy])` projects nonnegative radius and radians clockwise from
positive x on screen. The inverse gives radius and the principal angle;
angle at the center is not meaningful. `dot(id, point, r)`,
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
const sample = { data, domain: [20, 70] };
const histogram = P.layout({ ...sample, bins: 10 });
const violin = P.layout({ ...sample, view: "violin", bandwidth: 4 });
const swarm = P.layout({ ...sample, view: "beeswarm", radius: 5 });
const ridges = P.layout({ ...sample, view: "ridgeline", bandwidth: 4 });
const panels = P.layout({ ...sample, view: "small-multiples", columns: 2, bins: 10 });
const cumulative = P.layout({ ...sample, view: "ecdf" });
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
const band = P.layout({ view: "uncertainty", domain: [0, 80], data: [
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
separately from zero per row. Don't stack quantities with different units
or turn missing values into zeros.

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
- See also the [D3 scale conventions](https://d3js.org/d3-scale) for comparison. These helpers neither require D3 nor implement its complete API.
