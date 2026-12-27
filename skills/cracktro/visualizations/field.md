---
keywords: CracktroField, scalar grid, vector field, marching squares, filled contours, isolines, streamlines, particle advection, bilinear sampling, height field
---

# Sample and trace a field with CracktroField

Use a field when measurements or simulation snapshots already lie on a grid.
For a curve defined by a formula use [Math](math.md); for equilibria and
phase portraits use [Dynamics](dynamics.md).

`await CracktroViz.compute("field", config)` returns a [typed](../engine/viz-field.d.ts),
JSON-portable scene. The [shared worker](../visualization-engines.md) also
accepts `transform` jobs for individual calculations. No clock, DOM or
model code is needed for layout.

## Find a peak

```js
const peak = {
  width: 360, height: 360,
  values: [[0, 0, 0], [0, 2, 0], [0, 0, 0]],
  levels: [.5, 1.5],
  summary: "Two closed contours surround the center sample, the only peak at 2."
};
const map = await CracktroViz.compute("field", peak);
const probe = await CracktroViz.transform("field", "sample", [peak, [.5, 1]]); // { value: 1 }
```

Supply `values`, `vectors` (each entry `[vx, vy]`), or both on the same
rectangular grid. Rows run **down**, columns right. Optional `x` and `y` list
strictly increasing node coordinates, not cell edges; defaults are zero-based
indices. Unequal spacing is fine. All samples, coordinates and axis spans
must be finite. No gaps, ghost nodes, staggered velocities or extrapolation.
`sample(grid, [x, y])` returns the bilinear `value` and/or `vector`, or `null`
outside the closed domain. Pass `"nearest"` as the third argument to pick
the closest node (ties go to the higher index).

For synthetic fields only, instead of `values` and `vectors` pass explicit
axes and `peaks: [{ at: [0,0], amplitude: 2, sigma: 1 }]`. The worker samples
the sum of isotropic Gaussian peaks (positive standard deviation in axis
units) and its negative gradient. This is an illustrative profile, not a
heat-equation solve. Work is proportional to nodes times peaks, capped at
one million evaluations. See the [thermal study](examples/studies.mjs).

Scalar layouts return `range`, `levels`, `bands` and `isolines`. Use fixed,
increasing levels for comparisons. By default there are five equally spaced
interior cuts, fewer if indistinguishable, none for a constant field.

- Marching squares interpolates edge crossings. The bilinear saddle decides
  ambiguous connections; an exact crossing ends four branches at a junction.
  Paths join through ordinary shared points; `closed` paths repeat their start.
  Flat regions exactly at a level count as inside. A coincident grid edge
  bordering a nonconstant cell is traced once, with splits at crossings.
  Tiny islands can disappear
  between samples, and straight chords approximate curved level sets.
- `bands` holds **overlapping** polygons at or above each level. Paint them
  opaquely, low to high, over the below-first-level rectangle. Don't sum their
  areas. Use `filled: false` for lines only or `isolines: false` for fills only.

## Compare direction with transport

Here a synthetic flow bends upward, then downward. After one time unit the
two particles reach approximately `[0, -.5]` and `[0, 0]`.

```js
const x = [-2, -1, 0, 1, 2], y = [-1, -.5, 0, .5, 1];
const values = y.map(b => x.map(a => b - a * a / 4));
/** @type {CracktroViz.Point[][]} */
const vectors = y.map(() => x.map(a => [1, a / 2]));
/** @type {CracktroViz.Config<"field">} */
const flow = {
  x, y, values, vectors, height: 340, levels: [-.75, -.25, .25],
  streamlines: { seeds: [[0, -.5], [0, 0]], step: .08, steps: 40 },
  particles: { seeds: [[-1, -.25], [-1, .25]], dt: .1, steps: 10 }
};
const paths = await CracktroViz.compute("field", flow);
const next = await CracktroViz.transform("field", "advect", [flow, { seeds: paths.particles, dt: .1 }]);
```

Only `marks` use viewBox units (default 640 by 400). The other results
use grid coordinates. Both tracers use explicit midpoint integration of the
bilinearly sampled, **frozen** field. Seeds must be inside. A step that exits
is clipped to the boundary and stops; a stationary seed stays put.

| Layer | Interpretation |
|---|---|
| `glyphs` | Nonzero vectors only. One length scale per layout, relative to the largest displayed **projected** velocity. `stride` samples both axes (default: longer node count divided by 20, rounded up). Set `glyphs: false` to hide. Unequal screen scales distort angles and apparent speeds. |
| `streamlines` | Trace unit tangents both ways through each seed. `step` is distance (default: one quarter of the smallest node spacing), `steps` the cap per direction (default 128). A reversal within a step stops tracing. A lone point produces no line mark. |
| `particles` | Return final positions in seed order, as does `advect(grid, options)`. Positive `dt` is time per step, `steps` defaults to 1; use 0 for the initial positions. Velocity magnitude matters. |

Halve the step and compare at equal elapsed time or traced distance. Coarse
steps can miss turns; long traces can revisit loops. Seed density is not flux.
For changing fields advance with successive snapshots, not one long frozen
trace. For seek or replay restore the same seeds and logical steps.

## Alternative: isolines and relief

```js
const lines = await CracktroViz.compute("field", {
  x, y, values, height: 340, levels: [-1.5, -1, -.5, 0, .5],
  filled: false, heightScale: .5
});
const scene3D = {
  geometries: { surface: lines.geometry },
  objects: [{ id: "relief", geometry: "surface" }]
};
```

Pass `scene3D` to [Cracktro3D](../cracktro3d.md). `heightScale` opts into
indexed triangles at `[x, scaled value, y]`, Y up, with unit normals from
the neighboring Float32 vertex positions. Recenter large offsets before
upload if small height differences matter. `await CracktroViz.transform("field", "heightField", [grid, scale])` makes just the
geometry (default scale 1). Coordinates must remain distinct and positions
finite in Float32. State vertical exaggeration; prefer the plan view for
comparisons hidden by the surface.

## Read simulation output

- [PDE](../simulator-pde.md): `await CracktroViz.transform("field", "fromPde1d", [snapshots, "heat"])`
  stacks a named field from two or more published snapshots, with cell
  centers on x and `position.time` on y. Keep increasing times and fixed
  `state.dx` and cell count. Start a new history on reset or backward seek.
  This is **space versus time**, not a second spatial dimension. Interpolating
  cell averages does not preserve the solver's integral.
- [Physics](../simulator-physics.md): for a 640 by 360 world use
  `await CracktroViz.transform("field", "fromPhysics2d", [state, { x: [0, 320, 640], y: [0, 180, 360] }])`.
  Each in-domain body center distributes one count to four nodes by bilinear
  weights. `values` are counts, not density; `vectors` are weighted mean
  velocities (zero at empty nodes), not collision predictions. Out-of-bounds
  centers throw. Pass either adapter's returned grid to `compute` or `sample`.

## Limits and access

Use at least 2 by 2 nodes. Limits: 65,536 nodes, 32 levels, 65,536 cell-level
pairs, 4,096 sampled glyph sites and 65,536 bodies. Each tracer accepts up to
1,024 seeds, 4,096 steps per direction and 65,536 total steps including both
directions. Use fewer levels, larger stride or shorter traces for slides.
Grid validation (including each standalone `sample`) and meshing are linear
in nodes. Contouring costs `O(cells * levels)` time and worst-case space.
Tracing and body deposition add `O(log nodes)` lookup time per step or body.

Keep axes, levels and seed order fixed when stepping. Keys follow grid cells,
crossings and seed slots, not material identities through a split or merge.
Give the conclusion and units in `summary` and visible text, label levels
beside the map and provide a table of key sample values. Use arrows or
numbered positions as well as color. Offer a settled view for reduced motion.

## Primary references

- Nielson and Hamann, [The Asymptotic Decider](https://web.cs.ucdavis.edu/~hamann/NielsonHamann1991.pdf) (1991), bilinear face ambiguity.
- Runge, [numerical solution of differential equations](https://doi.org/10.1007/BF01446807) (1895), midpoint integration.
- Birdsall and Fuss, [Clouds-in-clouds, clouds-in-cells](https://doi.org/10.1016/0021-9991%2869%2990058-8) (1969), particle-to-grid weighting.
