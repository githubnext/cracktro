---
keywords: engine first, runtime engines, hand-drawn SVG, engine selection, engine ladder, story/engines.mjs, dossier engines, paper figures redraw, animation graph binding, Canvas drawing
---

# Engine first, SVG last

Slides default to hundreds of hand-placed `s("rect", { x: 412, ... })` calls
with CSS keyframes. That draws a picture; it doesn't compute, lay out or time
anything. The runtime already ships engines that do. **Plan each visual as
engine output, then paint it.** SVG and Canvas remain the *surface*: painting
`CracktroViz.svg(scene)` or a worker's state is engine use, coordinates you
typed are not.

## Ladder

For every content slide, climb in order and stop at the first rung that
carries the point. Record the rungs you tried in the dossier `engines`.

1. **Compute the mechanism.** Does a number, path or distribution change? Let a
   worker produce it: [`CracktroSim`](simulator-catalog.md) models and statistical
   workers, [`CracktroDynamics`](dynamics.md), [physics](simulator-physics.md).
2. **Compute the layout.** Charts, matrices, flows, trees, sets, curves, contours
   and trade-offs come from [`CracktroViz`](visualization-engines.md) and
   [`CracktroPlot`](data-story-apis.md). Architecture, workflow, lifecycle,
   sequence and timelines come from [`CracktroDiagram`](technical-diagrams.md);
   large networks from the [graph viewer](graph.md); code from [kinetic](kinetic.md);
   weighted trees from [treemap](treemap.md).
3. **Choose the renderer.** Hand-drawn explanation, prediction and annotation:
   [`CracktroSketch`](sketch.md). Depth, interiors, scale, camera beats:
   [Cracktro3D](cracktro3d.md) or [hybrid](cracktro3d-recipes.md#hybrid-transitions).
   Fields, flows, glow and material: [shaders](shaders.md); volumes: [voxels](voxels.md).
   Icons: [semantic icons](icons.md), never hand-drawn glyphs.
4. **Time it once.** Declare one [animation graph](animation-graph.md) per slide.
   Name each change as a signal and bind marks, shader uniforms, 3D poses, `sim`
   and soundtrack to it. No free-running CSS keyframes, timers or wall clock.
5. **Hand-draw last.** Bespoke paint only for what no engine expresses:
   a counted glyph grid, a metaphor illustration, a one-off cutaway. Keep it small
   and say why in the dossier.

## Story job → engine

| Story job | Engine and call | What steps or the graph advance |
|---|---|---|
| Distribution, spread, density, uncertainty | `CracktroViz.story("plot", { el, host, states })` | bins → split → observations |
| Overlapping cohorts, inclusive/exact sets, queries | `CracktroViz.story("sets", { el, host, states })` | membership → UpSet → deviation/query → lattice |
| Temporal similarity, lag shift vs DTW, shape centroids | `CracktroViz.transform("plot", "kShape" \| "alignSeries")`, `matrix` (`metric: "sbd"`) | raw → z-score → shift/warp → SBD cluster → centroid |
| Incremental spatial search, obstacles, rewiring | `CracktroViz.transform("decision", "spatialSearch")`, `CracktroD3.story` (`data-topology`) | sample → steer → first feasible → rewire → optimize |
| Belief simplex, POMDP bounds, action pruning | `CracktroViz.transform("decision", "beliefBounds" \| "beliefUpdate")`, `d3.barycentric` | prior → predicted observation → posterior → bound cut |
| Joint table factorization, CPTs, ancestral sampling | `CracktroViz.transform("multivariate", "factorize" \| "compareStages")`, `CracktroSim.population` | population → joint table → DAG → CPTs → synthetic compare |
| Keyed ranking, rescaling axis, line, stack or treemap written as D3 | [`CracktroD3.story({ el, host, states, draw })`](d3.md) | state; keyed marks morph, enter and exit |
| Optimization path, iterates, trade-off front | `CracktroViz` `decision` (recorded iterates) or `dynamics` | iterate or seed |
| Objective surface, posterior, potential | `CracktroViz` `field` contours; `math` curves | contour levels, overlay |
| Equation or derivation | `CracktroDeck.math`, [`CracktroDeck.explain`](simulator-slides.md#showing-the-math-behind-a-live-number) | derivation step |
| Stochastic estimate, sampling noise, variance | `CracktroSim.monteCarlo`, `inference`, [`variational`](sim/variational.md) | worker step, sample count |
| Belief update | `CracktroSim.bayes` | observation index |
| Queue, pipeline, agents, stock and flow | `CracktroSim.pipeline`, `agents`, `dynamics` | model time |
| Transport, diffusion, traffic | `CracktroSim.pde1d`, painted by shader or `field` | model time |
| System, data path, protocol, state machine | `CracktroDiagram` builders, `graph: { diagram }` | trace and highlight steps |
| Network beyond ~40 nodes | `CracktroGraph.slide` with a tour | tour stop |
| Code or algorithm change | `CracktroKinetic` `codeToTrace` or `beforeToAfter` | trace event |
| Hidden interior, scale, path through space | `scene3D` recipe | camera beat |
| Mechanical part, housing, blueprint, exploded assembly | [`scene3D: { cad }`](cracktrocad.md) | explosion, rotation, orbit |
| Concept sketch, prediction, annotation | `CracktroSketch.scene`, `prediction`, `annotate` | stroke progress |

Several engines share one graph, e.g.
`graph: { signals: { fit: 900 }, sim, viz: { host, engine: "field", states, progress: "--fit" } }`:
the worker computes, the contour view and any shader or soundtrack follow `--fit`.

Search the [metaphor catalog](metaphors/catalog.md) by engine for runnable recipes.

## Papers

Redraw each in-scope figure through the engine that produced its kind of
evidence, not as traced shapes: a loss curve through `plot`, a posterior through
`field` contours, an estimator comparison through a seeded worker on shared draws,
an architecture through `CracktroDiagram`. Keep the authors' reported numbers in a
cited, data-driven chart; label engine runs on illustrative inputs **SYNTHETIC**.
Missing engine for the paper's mechanism? Report it to the coordinator as a shared
need instead of hand-animating a fake run.

## Record and check

Dossier field (from `story/dossier.mjs init`):

```json
"engines": { "considered": ["viz", "sim", "sketch"],
  "reason": "plot bins the ELBO samples, a variational worker produces them; sketch lost on accuracy" }
```

IDs: `animation-graph`, `viz`, `plot`, `diagram`, `aw`, `icons`, `sim`,
`dynamics`, `physics`, `sketch`, `3d`, `cad`, `shaders`, `voxels`, `graph-viewer`,
`kinetic`, `treemap`. Data slides still record `visualization.engines` for the
`CracktroViz` catalog.

`card/finish.mjs` scans the slide script. A slide with **20 or more** hand-drawn
SVG or Canvas call sites and no engine besides icons fails `engines` unless the
dossier records at least two considered engines and a non-placeholder reason.
For the whole deck, from the layout root:

```sh
node <skill-dir>/story/engines.mjs          # Markdown table; --json, --min-svg N, ids
```

Coordinators review the table with Story Rank: aim for an engine on most content
slides, and treat a deck where none of them compute anything as a design defect.
The scan is static: helpers in other files and engine output painted by hand
need a reviewer's eye.
