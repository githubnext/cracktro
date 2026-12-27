---
keywords: CracktroMath, function plotting, parametric curves, implicit contours, adaptive sampling, matrix transformations, geometric constructions, function composition, derivative, integral
---

# Math curves and constructions

Use `await CracktroViz.compute("math", config)` to compare a function, its rate of change,
or the image of a shape under a transformation. For measured samples rather
than formulas use [CracktroPlot](plot.md); for an existing scalar grid use
[CracktroField](field.md).

The [worker](../visualization-engines.md) needs no DOM, clock, code strings,
callbacks or third-party math library.
The [typed API](../engine/viz-math.d.ts) returns a serializable scene with
`marks`, `summary`, `xDomain`, `yDomain` and one `results` entry per plot in
input order. Only marks use screen coordinates.

## Start with a function

```js
const wave = await CracktroViz.compute("math", {
  summary: "Sine crosses the origin rising; x is in radians.",
  plots: [{ id: "wave", kind: "function", f: ["sin", "x"] }]
});
```

Use a unique, stable `id` and a short `label` for each plot. The default
label is its kind and ID. Axes through zero appear when in range; set
`axes: false` to omit them. `width` and `height` default to 640 and 400.
`xDomain` defaults to `[-4, 4]`; by default `yDomain` is centered on zero
with equal units on both axes. Positive y points up. Explicit domains
must be increasing finite pairs. Unequal units distort angles and circles.

Expressions are JSON tuples, **not** JavaScript or strings such as `"x*x"`.
Use finite numbers, the variables in scope and these exact forms:

| Form | Meaning |
|---|---|
| `[op, a]` | `neg`, `abs`, `sqrt`, `sin`, `cos`, `tan`, `exp` or natural `log`; angles in radians |
| `[op, a, b]` | `+`, `-`, `*`, `/` or `pow` |
| `["compose", outer, inner]` | Evaluate `inner`, then bind its value to `x` in `outer`. For example `["compose", ["pow", "x", 2], ["sin", "t"]]` squares the sine of `t`. |

`function`, `derivative` and `integral` use `f` with `x`; their optional
`domain` defaults to `xDomain`. A `parametric` plot takes `x` and `y`
expressions in `t` and requires a parameter `domain`. An `implicit` plot
uses `f` in `x` and `y`. All expressions can use `"progress"`.

## Compare change and accumulation

```js
const sine = /** @type {const} */ (["sin", "x"]);
const calculus = await CracktroViz.compute("math", {
  summary: "From zero to pi, sine encloses two square units. Its derivative is zero at the peak.",
  plots: [
    { id: "area", kind: "integral", f: sine, domain: [0, Math.PI], label: "Area under sine" },
    { id: "rate", kind: "derivative", f: sine, at: Math.PI / 2, label: "Slope of sine" }
  ]
});
```

`results[0].value` estimates the **signed** integral (about 2) by composite
Simpson quadrature with 256 subintervals. Shading runs to the original
x axis; below-axis areas subtract even though they are shaded too.
`results[1].estimate` is `{ at, value }` when `at` is supplied. The dot
is on the derivative graph, not the source graph. Centered differences
sample both sides of each x, even at the displayed endpoints. The spacing
uses the domain span (capped at one unit) and the precision available at x. Both
estimates refer to the original function, not transformed pixels.

Use smooth functions and check important values independently. A centered
difference can hide a corner; cancellation, narrow peaks and rapid
oscillation can defeat either estimate. Split at known discontinuities.
An integral with undefined or unresolved intervals throws rather than
presenting a partial sum as the answer.

## Transform a curve and its vectors

```js
const shear = /** @type {const} */ ([[1, .5], [0, 1]]);
const frame = await CracktroViz.compute("math", {
  xDomain: [-2, 2], progress: 1,
  summary: "The shear moves the top of the unit circle half a unit right and keeps its height.",
  plots: [
    { id: "rim", kind: "parametric", domain: [0, 2 * Math.PI],
      x: ["cos", "t"], y: ["sin", "t"], matrix: shear, label: "Sheared unit circle" },
    { id: "up", kind: "vector", value: [0, 1], matrix: shear, label: "Image of the vertical radius" }
  ]
});
```

Each plot accepts a row-major `matrix: [[a, b], [c, d]]` and `translate:
[dx, dy]`. A point maps to `[a*x + b*y + dx, c*x + d*y + dy]` before
projection and clipping. A vector's `from` (default `[0, 0]`) translates;
its `value` does not. Results include transformed `from`, `value` and `to`.
A collapsed vector is a dot.

Use the [shared visualization controls](../visualization-engines.md) to
step between layouts with the same IDs. `progress` from 0 to 1 (default 1)
interpolates matrix entries from identity and translation from zero.
This is a shear or blend, **not** in general a rigid rotation. For a true
rotation use `sin` and `cos` of an angle driven by `"progress"` and
recompute the layout. If clipping or refinement changes the number of
points, show the sampled states rather than assuming point correspondence.

## Alternative: a level set and construction

```js
const section = await CracktroViz.compute("math", {
  xDomain: [-2, 2],
  summary: "Two diameters meet at the center of the unit circle.",
  plots: [
    { id: "level", kind: "implicit", f: ["+", ["pow", "x", 2], ["pow", "y", 2]], level: 1 },
    { id: "center", kind: "intersection", first: [[-1, 0], [1, 0]], second: [[0, -1], [0, 1]] }
  ]
});
```

`implicit` contours a continuous finite field at `level` (default 0) over
the two axis domains **before** transformation. Marching squares interpolates
grid crossings. Segment identities follow grid edges, not the order in
which branches appear. `results` reports sample and segment counts before clipping.
Nonfinite samples throw. A pole between nodes can look like a root; tiny
loops, tangencies and constant-level regions may have no visible boundary.
Try a finer grid or the parametric form before drawing conclusions.

Use `circle` with `center` and positive `radius` for a known circle.
`segment` or `midpoint` takes endpoints `a` and `b`. `intersection`
requires two finite segments with a unique crossing; zero-length,
parallel, nearly parallel and disjoint pairs throw. Midpoint and
intersection results expose the transformed `point`.

## Limits and accessible presentation

- Supply 1-16 plots, at most 64 nodes and depth 16 **per expression**.
  Scenes stop at 4096 marks. Invalid inputs and budget overruns throw.
- Curves start with 16 chords. Each chord is checked at the quarter,
  midpoint and three-quarter positions, plus an off-grid position to
  catch periodic aliases. If a probe misses the projected chord by more
  than `tolerance` (default 0.5 viewBox units), bisect and check again
  up to `maxDepth` (0-8, default 8). Undefined or unresolved leaves
  become breaks. Inspect
  `results[i].gaps` and `samples`; a gap need not be a mathematical pole.
  For depth `d`, at most `96 * 2**d - 15` curve samples are taken. Time and
  storage grow linearly in samples for a fixed expression.
- Implicit `resolution` is 2-128 cells per axis (default 64); grid work
  and storage are quadratic. Lower it for repeated layouts. No finite
  sampler proves continuity or guarantees it saw every feature.
- State the function, units, domain and takeaway in `summary` and the
  reading view. Label axes and key values in the surrounding slide. Use a
  marker or caption, not color alone, to distinguish curves. Give reduced
  motion and static exports the complete final state.

## References

- NIST DLMF: [numerical differentiation](https://dlmf.nist.gov/3.4)
  and [Simpson's rule](https://dlmf.nist.gov/3.5#ii).
- Nielson and Hamann, [The asymptotic decider](https://doi.org/10.1109/VISUAL.1991.175782)
  (1991), for ambiguous contour cells.
- Sutherland and Hodgman, [Reentrant polygon clipping](https://doi.org/10.1145/360767.360802)
  (1974), for viewport clipping.
