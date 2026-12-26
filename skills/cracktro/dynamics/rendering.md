---
keywords: CracktroDynamics.render, Cracktro3D worker trajectories, trajectory rendering, vector glyphs, scalar textures, basin map, occupancy density, potential landscape, hybrid transitions, attractor projection
---

# Render sampled dynamics

Use a flat plot for a value, a crossing or an exact comparison. Choose depth
only when it separates overlapping states or exposes a hidden coordinate.
See [setup](../dynamics.md), [story recipes](recipes.md),
[observed evidence](observations.md) and the [types](../engine/phase-render.d.ts).
The renderer projects **precomputed data**. It never calls a model, advances
a clock or fetches an asset. Run expensive analysis before the reveal.

## One sample, three surfaces

With `--with phase` and a dedicated SVG `plot` with a `viewBox`:

```js
const D = CracktroDynamics, R = D.render;
const bounds = [[-2, 2], [-2, 2]];
const trace = await D.compute({ op: "run", model: "damped", options: { id: "release", steps: 500 } });
const portrait = await D.compute({ op: "portrait", model: "damped", options: { bounds, size: 13 } });
const style = { ...portrait, bounds, glyphScale: .19, history: 240 };
const { graph } = D.playback([trace], {
  render({ index, traces, sample }) {
    R.svg(plot, traces, { ...style, sampleIndex: index });
    readout.textContent = `Time: ${sample.t.toFixed(2)} s`;
  },
});
```

- `R.geometry(traces, options)` returns pixel `paths` (trace ID, kind,
  evidence style, first sample index, XYZ points), `arrows` (from/to),
  and `guides` (keyed line segments). No DOM needed; in Node a side-effect
  import of `engine/phase-render.js` alone installs `CracktroDynamics.render`.
  With [CracktroPlot](../data-story-apis.md#shared-coordinates-for-css-and-svg)
  loaded, use its same linear scales for ticks and labels. Without it the
  projection has identical finite linear bounds. Y increases **up** in data.
- `R.svg(root, traces, options)` replaces the dedicated SVG's children;
  `R.canvas(ctx, traces, options)` clears and draws on a 2D context. Both
  return the geometry. Default `width,height` are the SVG viewBox size
  (otherwise 640 × 360), canvas backing size, or 640 × 360 for geometry.
  Author the accessible title and summary outside the replaced layer.
- A trace has unique `id`, `kind`, and ordered `samples: [{t,x,y}]`.
  `x` is the full state; `y` supplies plotted coordinates. One observable
  plots `[t,y[0]]`; two plot `[y[0],y[1]]`. Supply increasing `bounds` per
  displayed axis (default −1…1). Give the scene a third bound to show depth.
  `progress` defaults to 1 and clamps to 0…1 over each trace's **time**
  span. The head is the last reached sample, not an invented state. For
  aligned playback, `sampleIndex` overrides the fraction so float rounding
  cannot move the cursor one sample back. `history` limits visible samples per trace.
- **Deterministic flow:** solid path; state interventions break the line.
  **Map:** separate iterates. **Stochastic model:** open diamonds.
  **Observed:** crosses even for observations of a stochastic process.
  Never join missing intervals. Label the initial state, time direction,
  sample cadence, evidence and projected axes in HTML. Mark the current
  sample with one accent. For noisy paths show ensemble spread as well.
- `glyphs: [{at,delta}]` use observable units; `glyphScale` multiplies all
  displacements uniformly. Zero vectors have no arrow. Label normalized
  arrows as **direction**, not speed. Two `nullclines` families take
  `[[x1,y1],[x2,y2]]` segments. Label which rate vanishes on each.
  `equilibria: [{x,type}]` use square for stable, triangle for unstable,
  cross for saddle, plus for unresolved. Give spirals and numerical limits
  in text. Only overlay justified model features or clearly labelled,
  supported [empirical rates](observations.md#support-spread-and-confidence).
- Use `ink`, `field`, `accent` as `#rrggbb`. Or load
  [art direction](../art-direction.md) and set `family` to a registered
  family such as `"data-topographic"` for its ink, muted and accent tokens.
  Check contrast on the actual background.

## Graph-owned WebGL2

Load `3d` as well. Keep the [Cracktro3D](../cracktro3d.md) options intact:

```js
const { scene, options } = R.scene([trace], { ...style, width: 960, height: 540 });
graph.scene3D = { ...scene, host, options };
```

When building before the traces exist, pass a loader instead of an array.
Cracktro3D awaits it in `options.prepare` before allocating the WebGL2
buffers. Leaving aborts an unfinished load; a completed scene reuses its
traces on re-entry, camera changes and backward seeks.

```js
const orbit = R.scene(async ({ signal }) => [
  await D.compute({ op: "run", model: "lorenz", options: { steps: 2600 } }, { signal }),
], { bounds: [[-24, 24], [-32, 32], [-2, 54]], width: 960, height: 470 });
graph.scene3D = { ...orbit.scene, host, options: orbit.options };
```

For linked views, start one job in `enter` and have the loader await the
same result as `player.replace`, not a second solve. Abort that shared job
in `leave`. See the [Lorenz chapter](examples/deck.js) for the complete
graph, fallback and export lifecycle.

Use a positioned host with the specified aspect (default square). Keep the
same traces immutable for this scene. Compile again for a different dataset.
The graph's `channel` (default `--progress`) overrides static `progress`.
The default channel uses `--sampleIndex` when available. `--history` can
shorten the compiled window, `--fieldVisibility` sets arrow
opacity, `--cameraProjection` interpolates flat to oblique for three bounds.
Use one [graph](../animation-graph.md), not a second loop. WebGL2 instances
the static arrows, ensemble heads and observation/noise symbols. Continuous
segments and map samples are batched separately. Keep the exact comparison,
legend and non-color cues visible in HTML for reduced motion, forced colors,
export and missing WebGL. Only hide duplicated art under `[data-rendered]`.

`quality` bounds work; choose before solving. Reduce resolution or history
if a bound is exceeded; a failed validation does not imply convergence.

| Quality | Traces | Glyphs / transition marks | Visible samples + contour segments | Grid side | 3D long side |
|---|---:|---:|---:|---:|---:|
| `low` | 512 | 1,024 | 16,384 | 512 | 960 px |
| `medium` (default) | 2,048 | 4,096 | 65,536 | 1,024 | 1,440 px |
| `high` | 4,096 | 16,384 | 262,144 | 2,048 | 1,920 px |

## Scalar or categorical grids

Pass `grid: {width,height,values}` in any drawing call, including with
`traces: []`. Row-major, row zero at minimum Y. Supply a complete finite
rectangle. Keep a grid immutable: Canvas caches its raster by object identity.
`D.observations.recurrence` and `occupancy` results work directly.
For a two-parameter sweep in ascending row-major order, extract one scalar
response per cell. Don't concatenate the reverse sweep.

```js
// Reserve category zero for unresolved cells. Never color them as a winner.
const grid = { width: scan.size, height: scan.size,
  values: scan.cells.map(cell => cell.index + 1),
  palette: ["#4d5259", "#007a89", "#e89845"] };
const layer = R.scene([], { grid });
```

- Scalar: `range` (default `[0,1]`) clamps and rounds to 256 levels;
  `colors` is a two-stop RGB ramp. Label saturation and preserve original
  numbers for exact readings. Categorical: `palette` of 1–16 `#rrggbb`
  colors, integer zero-based IDs, no blending between classes. Pair with
  names, counts or boundaries. SVG supports up to 4,096 cells; prefer
  Canvas or the texture pass for dense maps.
- `R.raster(grid, quality)` returns bottom-up RGBA bytes for a CPU reference.
  The [native pass](../cracktro3d.md#custom-glsl-and-native-passes) uploads
  one nearest-filtered R8 texture per renderer, draws behind meshes, and
  releases it on disposal. The [browser check](../engine/phase-render.browser.test.mjs)
  compares actual readback to the CPU reference (one byte tolerance), not
  GPU results to another invocation of the same shader. Neither path uses
  a display texture as numerical input.
- A scalar grid can set `contour` to a level within `range`. The shader and
  CPU raster highlight cells crossing the quantized threshold relative to
  the lower or left neighbor. This one-cell white edge is a display aid.
  Use `D.contours` on the original samples for interpolated geometry.

## GPU accumulation and particle motion

Both adapters return a native `{scene, options}`. Bind as above. Numerical
claims still use the worker results, not pixel colors or particle positions.

```js
const sweep = await D.compute({ op: "sweep", model: "logisticMap",
  options: { parameter: "r", values: D.axis([2.5, 4], 400), steps: 400, keep: 64 } });
const heat = R.accumulation(sweep, { range: [0, 1], bins: 256, gain: 8 });
const portrait = await D.compute({ op: "portrait", model: "damped", options: { bounds, size: 32 } });
const particles = R.advection(portrait, D.grid(bounds, 16), { dt: .02, steps: 64 });
```

`accumulation` bins one sweep in sample order, adds one point per retained
response to a texture at setup, then reuses it. `gain` is an integer 1–255,
default 8. Color saturates at 255; disclose the gain and `outside` count.
The CPU reference is `D.sweepGrid(sweep, {range, bins})` with display
`range: [0, 255/gain]`. Use its integer counts for analysis.

`advection` requires a deterministic continuous portrait's raw `flow`, not
normalized arrows or observed drift. A vertex shader uses bilinear velocities
from a float texture and explicit midpoint steps from each seed. `--progress`
selects a prefix of 1–128 configured steps, with no accumulated frame state.
Use `particles.sample(frame)` for the CPU reference in seed order. A seed
leaving the grid returns `null` and disappears. Check smaller `dt` and denser
grids; interpolation, boundary rounding and long horizons can change paths.
The browser fixture checks a harmonic field under forward and backward seeks
within one pixel per axis, and accumulated colors within one byte per channel.

## Ten keyed transitions

`R.transition(kind, rows, options)` compiles one row per persistent `key`.
It returns `scene`, `options`, exact `marks` (`source`, `spatial`, `target`,
`sourceKey`, `targetKey`, optional `label`, `color`) and `sample(frame)`.
Use `sample(frame).points` in mark order for normalized positions during a
reveal, **not** as model states. The source and target are exact data.
Motion between them changes the encoding, not the simulation.

```js
const link = R.transition("time-state", trace.samples.map(({ t, y }, i) =>
  ({ key: `${trace.id}-${i}`, t, x: y[0], y: y[1] })), {
  channel: "--reveal", domains: { t: [0, trace.samples.at(-1).t], x: bounds[0], y: bounds[1] },
});
const linkedGraph = link.bind(host, { signals: { reveal: 1600 }, stillMs: 1600 });
```

`bind(host, graph)` returns a graph with `scene3D` and a chained `render`.
It sets the art-direction `data-endpoint` (`source`, `spatial`, `target`)
on the host. Keep the native answer visible without `data-rendered`.
Use the same mark keys in native SVG `data-key`; for aggregate endpoints
derive `data-members` from rows sharing the same endpoint key. Repeated
keys must agree on position. Explain reordering or reorientation. Use an
existing StepRise channel instead of `--reveal` for a stepped reveal. The
default `--progress` starts at 0; .4–.6 holds the spatial view. The camera
is locked throughout. `domains` fixes each named field scale across beats;
otherwise extents are fitted once (constant fields centered). Start, bin and
arrow-tip coordinates share the corresponding x/y scale.

| Kind | Row fields besides `key` | Keep fixed |
|---|---|---|
| `simulation-phase` | physical `u,v`, `t,x,y` | Same live actor and accepted snapshot → phase point. |
| `time-state` | `t,x,y` | Time cursor → state-space sample. |
| `population-density` | `x,y,cx,cy,density,targetKey` | Each member → its bin center; retain membership, area and support. |
| `field-motion` | `x0,y0,dx,dy,t,x,y` | Field site → arrow tip → actual particle sample from that seed. |
| `contour-potential` | `x,y,potential` | Contour site → justified height. Require `options.model` with an explicit continuous `potential` function. Supply precomputed values, not code. Optional `columns` connects a regular row-major grid into a wire surface. |
| `trajectory-ensemble` | `x0,y0,run,x,y,sourceKey` | Baseline sample → matched-time samples of identified runs. |
| `phase-bifurcation` | `x,y,parameter` | Phase sample → its column and exact response x. |
| `sweep-regime` | `parameter,other,response,label,color` | Parameter pair → labelled class on the regime map. |
| `attractor-projection` | `x,y,z` | Same 3D sample → x/y plane; overlap is not a collision. |
| `perturbation-displacement` | physical `u,v`, baseline `x0,y0`, perturbed `x,y` | Physical nudge → displacement `(x−x0,y−y0)` via magnitude. Use commensurate units. |

Only the supplied model justifies a potential. The renderer checks its
declaration, not the mathematics. Explain units and the relationship of
the field to the gradient. Never lift an arbitrary density, speed or basin
classification into an energy claim. Check Back, rapid advances, capture
and a static native answer before presenting.
