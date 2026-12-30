---
keywords: visualization engines, CracktroViz.story, chart selection, portable geometry, SVG marks, layout worker, graph.viz, D3, CracktroD3, keyed DOM joins
---

# Visualization engine catalog

Start with the question, not the chart. When [exploring concepts](visual-language-record.md),
record the relevant IDs in `visualization.engines.considered` and why you chose
or rejected them in `visualization.engines.reason`. For example, consider
`["flow", "hierarchy"]` for a build queue: a ribbon can show a merge, but
one tree cannot give the same job two parents. If the audience only needs the
failure rate, show the fraction instead. Record visible techniques separately.

To write a chart as D3 code, use [CracktroD3](d3.md) (below the table). When
native DOM elements must keep their identity across steps, see the
[deck-local D3 join example](https://github.com/githubnext/cracktro/tree/main/demos/d3#where-d3-fits-in-cracktro):
a pinned selection module on one slide-owned host while Cracktro controls playback.

## Select a computation

Each link includes configurations, assumptions, costs, limits and primary
references. Limits bound work, **not** the number of legible marks on a slide.

| ID | Question and input | Reveal, then check | Dominant work and guardrails |
|---|---|---|---|
| [plot](visualizations/plot.md) | How variable are runs, or which series share a shape? Numeric samples, intervals or equal-length series. | Bin, split by group, align (`zscore`, `alignSeries`, `kShape`) or show observations. | Sorting `n` samples costs `O(n log n)`; FFT cross-correlation is `O(m log m)`. |
| [matrix](visualizations/matrix.md) | Which services form a cycle, or how close are series? Named cells, directed edges or vectors (`euclidean`, `sbd`, `dtw`). | Move arrows into cells, then permute or cluster. Strong components are not correlation clusters. | Up to 16,384 cells; average linkage is cubic, up to 128 items per axis. |
| [field](visualizations/field.md) | Where does heat move? Scalar or vector samples on rectangular axes. | Add flux to contours, then lift the scalar. A streamline is not a time history. | Marching squares visits up to 65,536 cell-level pairs; use fewer cuts for dense grids. |
| [dynamics](visualizations/dynamics.md) | Which initial states converge? A planar model and seeds, or recorded stocks. | Follow trajectories, estimate basins, then sweep a parameter. Nonconvergence is not proof of instability. | RK4 costs steps times trials, capped at 500,000 steps. Distinguish analytical roots from Newton estimates. |
| [flow](visualizations/flow.md) | Where did the total go? Nonnegative transfers or complete cohort paths. | Split, route, redistribute. State omissions and explain imbalances before comparing widths. | Weighted ordering uses `O(n log n)` per pass over nodes and route legs; 1,024 ribbons. |
| [hierarchy](visualizations/hierarchy.md) | What consumes a budget? A rooted tree with additive leaf weights. | Partition, drill down, roll up. Rename the denominator when focus changes. | Sorting `O(n log n)`, packing worst case quadratic; 2,048 nodes. |
| [multivariate](visualizations/multivariate.md) | Which profiles fit constraints, or how does a discrete table factorize? Numeric rows or discrete tables/DAGs. | Brush, reorder, check pairs, or factorize CPTs and compare synthetic stages. | `n` rows by `d` axes; discrete tables up to 65,536 cells; 50,000 marks. |
| [sets](visualizations/sets.md) | Who meets several requirements? Member IDs per set, optional queries and attributes. | Show membership, exact/inclusive UpSet, independence deviation, queries and lattice. | Index observed memberships (up to 50,000); lattice up to 8 sets, circles to 3. |
| [math](visualizations/math.md) | How does a transformation change a curve? Expression tuples or geometric primitives. | Apply a map, show slope or signed area. Sampling can miss poles or small loops. | Adaptive bisection to depth 8; implicit grids up to 128 cells per side. |
| [decision](visualizations/decision.md) | What survives a trade-off, spatial search or belief update? Objectives, surfaces, obstacles or POMDP bounds. | Prune dominated options/actions, rewire search trees (`spatialSearch`) or project beliefs (`simplex`). | Sort up to 2,048 options; RRT* up to 2,500 iterations; 4,096 surface samples. |

To author a chart as D3 code instead of an engine config, use
[CracktroD3](d3.md): keyed `data()` joins, scales, axes and transitions compile to
the same scenes, and each join key becomes the mark id that Viz morphs.

### Narrative intent → first candidates

Match the audience's question before choosing marks, and record considered
candidates in `visualization.engines.considered` and `visualization.engines.reason`:

| Narrative intent | First candidates |
|---|---|
| Which groups overlap? | `sets` (UpSet, membership matrix, inclusive lattice, query overlays) |
| Which observations behave similarly? | `matrix` (`correlation`, `distance` with `sbd`/`dtw`), `plot` (`zscore`, `alignSeries`, `kShape`), `multivariate` |
| How does a solution improve? | `decision` (`spatialSearch`, `trajectory`, `pareto`), `CracktroViz.milestones` |
| What does an agent believe? | `bayes` (scalar), `decision` (`simplexProject`, `beliefBounds`), `d3.barycentric` |
| Which possibilities were rejected? | `decision` (`spatialSearch` rejected/rewired edges, `beliefBounds` strict pruning), `CracktroD3` (`data-topology`) |
| How does evidence change a decision? | `decision` (`beliefUpdate`, `beliefSearch`), `CracktroSim.bayes` |
| How does a distribution factorize? | `multivariate` (`factorize`, `conditional`, `compareStages`), `matrix`, `population` |
| How does structure evolve? | `CracktroD3` keyed joins (`d => d.id`, `linkDirected`, tidy `tree`) |
| How does a representation change? | `CracktroViz.stageTransition`, `CracktroViz.emphasize`, coordinated `viz` scenes |
| `How does a continuous system evolve?` | `dynamics`, `field`, `phase` (`CracktroDynamics`) |

See [Test of Time algorithm recipes](visualizations/test-of-time.md) and the
[Test of Time laboratory](visualizations/examples/test-of-time.html) for full
selection/rejection cards, provenance and interactive reference slides for
UpSet, k-Shape, RRT\*, SARSOP and PrivBayes.

These synthetic **inputs** are independent. Pass one value to its engine;
the dictionary is not a deck manifest.

```json
{
  "plot": {"data":[{"id":"a","value":3},{"id":"b","value":8}],"bins":2},
  "matrix": {"kind":"dependency","rows":["API","DB"],"entries":[["API","DB"]]},
  "field": {"values":[[0,1],[1,2]],"levels":[0.5,1.5]},
  "dynamics": {"model":"oscillator","parameter":0.35,"seeds":[[1,0]]},
  "flow": {"links":[{"source":"Queue","target":"Ship","value":7},{"source":"Queue","target":"Hold","value":3}]},
  "hierarchy": {"root":{"id":"Queue","children":[{"id":"Ship","value":7},{"id":"Hold","value":3}]}},
  "multivariate": {"axes":["ms","jobs"],"rows":[{"id":"A","values":{"ms":32,"jobs":80}},{"id":"B","values":{"ms":56,"jobs":96}}]},
  "sets": {"sets":[{"id":"Fast","members":["A","B"]},{"id":"Cheap","members":["B","C"]}]},
  "math": {"plots":[{"id":"wave","kind":"function","f":["sin","x"]}]},
  "decision": {"points":[{"id":"A","x":8,"y":80},{"id":"B","x":5,"y":96}]}
}
```

## One contract, no new renderer

All ten engines compute in Web Workers. Use `CracktroViz.story` for presenter
steps or `await CracktroViz.compute("matrix", config, { signal })` for a
single result. Use `transform` for a standalone calculation, e.g.:

```js
const bounds = await CracktroViz.transform("plot", "domain", [[3, 7, 14], { zero: true }], { signal });
const shared = await CracktroViz.transform("sets", "intersection", [sets], { signal });
```

Pass a literal engine ID, an allowed operation and its arguments as an
array. Each request owns a worker, so batch rows or points rather than
starting one job per mark. Use the guides' `await` examples in an async
hook, not `build()` or a frame callback. On the page, only bind controls,
sample transitions, select and paint returned geometry. In Node, tests and
offline preparation can use `import matrix from "./engine/viz-matrix.js"` and call `matrix.layout(config)`
or the corresponding engine directly. Keep configurations plain data: finite
numbers, strings, booleans, arrays, records and explicitly supported nulls.
No scripts, function values, URLs for models or imports, clock or live DOM.
Use stable entity IDs, fixed sample order and the same units across states.

Use `CracktroViz.Config<"matrix">` for the input and `CracktroViz.Result<"matrix">`
for the return value. Every [typed layout](engine/viz.d.ts) contains:

- `width`, `height` (default 640 by 400), `summary` (accessible text) and
  `marks` in paint order. Additional analytical fields are documented by
  the engine. Save the JSON, not scale functions, renderer or worker state.
- Each mark has a unique `id`, `kind`, geometry and optional `group`, `label`,
  `fill`, `stroke`, `strokeWidth` and `opacity`. Use `CracktroViz.id(...parts)`
  for compound keys. Do not key by the current rank or pixel position.
  Hexadecimal fills and strokes take 3, 4, 6 or 8 digits (RGB or RGBA).
- Marks use viewBox units from top left, x right, y down. Circles have
  `x,y,r`; rectangles `x,y,width,height`; lines `x1,y1,x2,y2`; polygons
  and polylines `points` as `[x,y]` pairs; text `x,y,text` with optional
  `anchor` and `fontSize`. Map data with [Plot](visualizations/plot.md);
  don't apply the transformation a second time to marks.

`CracktroViz.validate(scene)` checks the portable fields, not the truth
of a claim. `host.replaceChildren(CracktroViz.svg(scene))` draws a static
image with the scene's accessible name. Give the host a size. Or draw the
marks on Canvas, position HTML with them, or feed model-space geometry
such as Field's `geometry` to [Cracktro3D](cracktro3d.md). No layout
installs a viewer, starts animation or takes over input.

`CracktroViz.hitTest(scene, x, y, tolerance)` returns the topmost geometric
mark at a viewBox point (default tolerance 2), or `undefined`. Convert a
pointer with `new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse())`
on a mounted image. Text metrics depend on the host and are excluded.
`CracktroViz.select(scene, key)` finds a mark ID or group across views.
Use `{ id: key }` or `{ group: key }` instead of a string when names may
overlap. `CracktroViz.emphasize(scene, selection, { mutedOpacity, stroke, preserve })`
returns a non-mutating highlighted scene for coordinated cross-view selection
without rerunning a worker. When changing representations (such as matrix →
graph or population → table → DAG), `CracktroViz.stageTransition(from, to)`
builds `[from, bridge, to]` so shared semantic anchors move while incompatible
scaffolding fades without inventing invalid intermediate states. For iterative
algorithms, keep full traces out of `states` and call
`CracktroViz.milestones(trace, { maxStates, goal })` to retain initial,
discovery, first-feasible, rewiring/pruning, major-improvement and convergence
milestones within the 64-state budget.
Picking respects paint order and adds stroke width only for a
painted stroke.
The SVG exposes `data-viz-id`, `data-viz-group` and `data-viz-label`; these
are metadata, not keyboard controls. Provide named buttons or a reading table
for the same selection without pointing or distinguishing colors.

## Presenter steps and worker lifetime

In an external slide script:

```js
CracktroDeck.slide({
  id: "dependencies",
  build() {
    const host = CracktroDeck.h("div", { style: "height:600px" });
    const title = CracktroDeck.h("h1", {}, "API and DB call each other");
    const el = CracktroDeck.h("section", { class: "slide" }, title, host);
    /** @type {CracktroViz.Config<"matrix">} */
    const calls = { kind: "dependency", rows: ["API", "DB", "UI"],
      entries: [["UI", "API"], ["API", "DB"], ["DB", "API"]] };
    const hooks = CracktroViz.story("matrix", { el, host,
      states: [{ ...calls, view: "network" }, calls, { ...calls, order: "blocks" }],
      describe: i => ["Calls", "Row calls column", "Mutually reachable services"][i] });
    return { el, group: "light", ...hooks };
  }
});
```

Already know the geometry? Pass 2-64 [scenes](#one-contract-no-new-renderer)
in a single options object instead of an engine and states. This uses the
same `graph.viz` painter without a layout worker. For example, inside `build`:

```js
const host = CracktroDeck.h("div", { style: "height:600px" });
const el = CracktroDeck.h("section", { class: "slide" }, host);
/** @type {CracktroViz.Scene[]} */
const scenes = [40, 280].map((x, i) => ({
  width: 320, height: 160, summary: i ? "Parcel delivered" : "Parcel waiting",
  marks: [{ id: "parcel", kind: "rect", x, y: 100, width: 24, height: 24,
    via: i ? [[160, 30]] : undefined }],
}));
return { el, group: "light", ...CracktroViz.story({ el, host, scenes,
  duration: 650, describe: i => scenes[i].summary }) };
```

Keep the same mark ID to move a mark. For a detour, put `via` on the
destination circle, rectangle or text mark: these are absolute `[x,y]`
waypoints for its position (top left for a rectangle), equally spaced in
reveal progress. An entering mark fades in starting at the first waypoint.
Omit `via` for straight motion; don't combine it with polar `angles`.

Both forms of `story` return the existing stepper and [animation graph](animation-graph.md)
hooks. The worker form lays out 2-64 states once per visit, not per frame. The first is
visible on entry, then each advance samples a `StepRise` track (`duration`
in ms, default 480). Back steps restore earlier endpoints. Pass `onStep`
to update a visible explanation. Reduced motion settles the selected step;
export advances through all states and captures the final one. Write the conclusion and key values with
units and uncertainty in visible text and the [reading view](data-stories.md).

For a custom graph, use `viz: { host, engine: "matrix", states }` or
`viz: { host, scenes: [before, after], progress: "--split" }`. Supply
1-64 states, or an array of outputs with distinct hosts inside the slide.
`progress` names a numeric graph signal: 0 to 1 spans all states. Without
it the presenter step selects the state; `--reveal-1` and later numbered
signals interpolate advances if provided. `CracktroViz.interpolate(a,b,t)`
matches IDs, moves compatible shapes and equal-length point arrays, and fades
unmatched or incompatible marks. In-between frames are not new observations.
Set a different `topology` string on incompatible outlines. For polygons
and polylines, optional `pointIds` track vertices by identity rather than
slot. Alternatively, `angles` supplies one unwrapped clockwise angle in
radians from positive x per vertex (one for a circle or text anchor).
This interpolates radius and angle about the viewBox center.

Use `await CracktroViz.update(host, nextStates)` on an active worker output
for a filter or slider. Keep the state count and engine unchanged. A newer
update cancels stale work. Leaving aborts the visit, terminates pending
workers and removes the SVG. Returning to a parked tour with B restores
the presenter step and recomputes the latest inputs, not the initial ones.
For standalone `compute` and `transform`, pass an
`AbortController` signal and abort on disposal. Handle rejected jobs;
there is no main-thread fallback. Graph jobs transfer only
portable fields and reject over 50,000 marks across one output's states.
Use far fewer on stage: interpolation and DOM updates still cost work
per mark and vertex. Aggregate, filter or precompute instead of dropping
observations silently.

## Load only what the deck uses

[Scaffold](setup-build.md) detects `CracktroViz.story({ host, scenes })`
as Viz alone. It detects literal `CracktroViz.story("flow", ...)`,
`CracktroViz.compute("flow", ...)`, `CracktroViz.transform("plot", ...)`,
`CracktroViz.mount(host, { engine: "flow", states })` and inline `graph.viz`
configurations, including calls inside template substitutions. It copies the worker, requested
engines, declarations and helpers. Only `viz.js` is a page script; don't
add tags for `viz-*.js`. For indirect choices force `--with viz-flow,viz-sets`
and rerun scaffold with `--typecheck`. Serve over HTTP(S), not `file:`.
Keep the worker and its modules beside `viz.js`. Use `--with viz` alone
to render precomputed scenes. Tags and imports of an authored `./viz.js`
stay local, as do slide files such as `deck/viz.js`. Rename an authored
helper and update its references before installing the Viz host at the
same path. Keep the runtime ownership header on managed copies.

Flow, Hierarchy and Sets need just Viz. Field adds shared marching
squares; Matrix and Multivariate add Plot; Math and Decision use both helpers. Dynamics
also uses the [native phase](dynamics.md) core, model definitions and analysis
inside its worker. `viz-dynamics` does not install the native `phase` player
or select the `dynamics` stock simulator. `viz-plot` selects the analytical
worker, whereas `plot` still exposes only `CracktroPlot.linear` for existing
CSS and SVG rendering. No new runtime packages or external services.

## What to reuse

| Existing source | Keep or extract |
|---|---|
| `starter/deck/feature-data-story.js`, `feature-visual-concepts.js` | Keep the existing `linear`, references and CSS percentage scales. Reuse Plot axes, reusable dots and keyed mark transitions instead of new per-slide coordinate math. |
| `demos/path-dependence/deck/urn-lab.js` | Share time axes, categorical strips and line geometry with Plot. The seeded urn process and ghost comparison are specific to the story. An adoption tick is not a Sankey weight. |
| `demos/ocean-carbon/deck/carbon-lab.js` | Use Plot's signed stacks, fixed scales, rectangles and ticks for budgets. Keep carbon units, evidence and the conservation explanation with the slide. |
| [Sim](simulator.md), [statistics](simulator-statistics.md) and model workers | Keep simulation time, random streams, online moments and trial histories in Sim. Feed recorded states to Field, Dynamics and Decision. Plot's default quantile matches Sim's nearest rank. |
| [MSAGL graph worker](graph.md), [treemap viewer](treemap.md), [technical diagrams](technical-diagrams.md) | Keep graph routing and large interactive viewers for exploration, diagrams for authored structures. Use Matrix or Hierarchy when an explanation needs portable keyed endpoints. |
| [CAD](cracktrocad.md) | Use for dimensioned parts, housings and exploded assemblies instead of hand-built meshes. |
| [3D](cracktro3d.md) and [animation](animation-graph.md) | Reuse the existing scene, worker clock, observations, seek and still lifecycle. Add depth only when it answers a second question. |

## Visualization laboratory

From `skills/cracktro`, run:

```sh
node serve.mjs --dir visualizations/examples --serve . --port 0
```

Open the printed [lab](visualizations/examples/index.html) URL. Use Right
and Left or a view button, Alt+Right/Left to change study, and arrow keys
on the slider. While the first worker runs, the chart shows "Computing layout".
Slider updates keep the last chart visible until its replacement is ready.
The [synthetic fixtures](visualizations/examples/studies.mjs)
compare the same 100 builds as transfers and partitions and the same runner
pools as samples, profiles, memberships and trade-offs. Add return calls to
test the dependency blocks. Compare numerical Duffing basins with analytical
equilibria. [Field and Math](visualizations/examples/deck.js) keep the flat
reading alongside an optional height mesh or time-depth trajectory; the same
graph drives both. The 2D finding must stand without WebGL.

```sh
node --expose-gc visualizations/benchmark.mjs
node --test visualizations/catalog.test.mjs visualizations/lab.browser.test.mjs
```

The benchmark measures warm Node layout only, not startup, transfer, SVG
painting or GPU cost. Compare median times, serialized geometry and estimated
retained heap on the same host. The browser check uses the existing
[browser tooling](perf.md). Review the result at normal speed and at rest;
check bounds, labels, identity, scales, keyboard access, cancellation on
leave and the exported finding. See [review](story-review.md).
