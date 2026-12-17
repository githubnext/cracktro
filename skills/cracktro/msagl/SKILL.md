---
name: cracktro-msagl
description: Use Cracktro's scaffolded graph and diagram tools, which use the vendored MSAGL layout engine; choose layouts and routing and understand the engine's verified gotchas.
license: MIT
---

# MSAGL layout through Cracktro

This is a low-level reference for Cracktro's vendored MSAGL engine. For deck
work, go through Cracktro's scaffold and graph APIs; do not install
`@msagl/core` or build a separate MSAGL worker or viewer.

From the consuming repository root, first discover and confirm
`.github/cracktro.md` as described in [`setup.md`](../setup.md), then scaffold
the graph engine:

```sh
node <skill-dir>/scaffold.mjs --with graph
```

Use [`graph.md`](../graph.md) for a large or explorable graph with
`CracktroGraph`, and [`diagram-layout.md`](../diagram-layout.md) for a static
diagram baked into a slide. Those supported paths choose the worker, vendored
engine, layout format and rendering; the scaffold copies the pinned
`graph.js`, `msagl.js` and license when the deck uses graphs or when `--with
graph` is given. To precompute a known graph, use the installed skill's CLI:

```sh
node <skill-dir>/graph/layout.mjs <graph.json> --out <deck>/assets/graphs/<name>.layout.cgl
node <skill-dir>/graph/layout.mjs <graph.json> --out <deck>/assets/graphs/<name>.layout.cgl --check
```

The low-level snippets in the references describe the upstream API for
understanding Cracktro's engine behavior. They are not deck entry points; do
not install or bundle that package in a consuming deck.

### Layout and routing by graph size

These upstream measurements help explain the available algorithms; they are
not instructions to bypass Cracktro's APIs. For deck settings, follow the
layout and routing rules in [`graph.md`](../graph.md).

| Graph | Layout | Edge routing | Typical time |
|---|---|---|---|
| Directed, ≤ 1000 nodes and ≤ 2000 edges | Layered (Sugiyama). Switch TB → LR when the result is more than 2× wider than tall (≤ 500 nodes). | `SugiyamaSplines` (routed inside the layered layout, with label slots) | 1k nodes: 0.45 s |
| Any, ≤ 300 nodes | Force (`FastIncrementalLayoutSettings`) | `Spline`; `SplineBundling` when edges > 3 × nodes | 150 nodes: 0.25 s |
| Any, ≤ 3000 nodes | Force | `Sleeve` with `smoothCorners` | 1.5k nodes: 2.5 s |
| ≤ 5000 nodes | Force | `StraightLine` | 5k nodes: 1.7 s |
| > 5000 nodes | MDS (`MdsLayoutSettings`), with the scale pinned to about 3 × node height | `StraightLine` | 10k nodes: 2.1 s; 20k nodes: 6.9 s |

Timings are Node 26 on an Apple-silicon laptop.

Cracktro's graph guides use this preference order:

1. Use layered (Sugiyama) for directed or hierarchical graphs; reserve force for
   genuinely undirected networks and MDS for graphs too large for layered
   layout to finish.
2. Keep edge bundling enabled and adjust spacing if routes fail.
3. Use rectilinear routing only for intentionally orthogonal diagrams.
4. Follow the fallback behavior in `graph.md`; do not implement a separate
   worker or routing fallback in the deck.

### Spacing and shapes

Relative to the median node height `h`:

- **Spacing**
  - Layered `NodeSeparation`: ≈ 0.75 h. Set it through `commonSettings`.
  - `LayerSeparation`: ≈ 1.5 h. Values below 30 are clamped to 30.
  - Force uses its default `NodeSeparation` of 20.
- **Padding**
  - `edgeRoutingSettings.Padding = 4`: the gap between edges and nodes (default 2).
  - `PolylinePadding = 2` (default 1).
- **Arrowheads**
  - `Arrowhead.length = max(6, 5 × strokeWidth)`. The default length of 5 is too small for a 1.5 px stroke.
  - The curve is trimmed by that length. Draw the arrowhead from `curve.end` (its base) to `targetArrowhead.tipPosition` (its tip).
- **Bundling**
  - Set `bundlingSettings.EdgeSeparation = 2`. The default of 0.5 merges each bundle into one thick strand.
  - In every other mode, set `bundlingSettings = null`: once set, `SplineRouter` bundles whatever the mode is.
- **Node shapes**
  - Use rounded rectangles sized to the text, e.g. `CurveFactory.mkRectangleWithRoundedCorners(w, h, r, r, center)` with `r = min(6, h/4)`.
- **Fallback**
  - Catch layout errors, switch to `StraightLine`, then call `requireRouting()` and `routeEdges` again.
  - Give any edge still without a curve a straight `LineSegment`.

## Must-know gotchas

These were all reproduced against 1.1.25. Details and source lines are in
[references/gotchas.md](references/gotchas.md).

1. **Coordinates are y-up.** Flip with `top - y` for SVG or canvas.
   `layoutGraphWithSugiayma(gg, null, true)` is the only entry point that
   returns screen coordinates.
2. **`SugiyamaLayoutSettings.NodeSeparation` is getter-only**, and assigning it
   throws. Use `settings.commonSettings.NodeSeparation`.
3. **`CancelToken` is ignored** by layered and force layouts, even when it is
   already canceled. Cracktro's graph viewer runs layout in its own worker and
   handles cancellation; do not create a second worker in deck code.
4. **PivotMDS overwrites `ScaleX`/`ScaleY` with 200**, so an average edge is 200
   units long, whatever you set. Pin the scale with `Object.defineProperty`
   (see [layout-settings](references/layout-settings.md#pinning-the-mds-scale)).
5. **`bundlingSettings` is sticky.** Switching the mode back to `Spline` still
   bundles. Set it to `null`.
6. **Bundling and Sleeve need non-overlapping nodes.** Bundling silently leaves
   every edge without a curve; Sleeve throws a CDT error.
7. **Edge labels need curves.** With `EdgeRoutingMode.None`, or when an edge is
   left unrouted, label placement throws `reading 'edgePoints'`.
8. **`SugiyamaLayoutSettings.AspectRatio` does nothing**, because
   `StretchToDesiredAspectRatio` is never called. Use the LR direction for wide
   DAGs instead.
9. **Layered layout of large cyclic or undirected graphs is very slow**: a
   2k-node network took 66 s. Use force or MDS for anything that isn't mostly
   a DAG.
10. **`EdgeRoutingSettings.toJSON` loses the `Sleeve` mode**: it round-trips
    to `Spline`.

## References

- [references/layout-settings.md](references/layout-settings.md): building the
  geometry graph, node boundaries, the entry points, and every tunable field of
  Sugiyama, MDS and FastIncremental layout, with defaults.
- [references/edge-routing.md](references/edge-routing.md): routing modes,
  bundling, sleeve, rectilinear, re-routing after moves, arrowheads and edge
  labels.
- [references/performance-and-workers.md](references/performance-and-workers.md):
  benchmarks up to 20k nodes, memory, the Worker pattern, cancellation and
  transferring results.
- [references/reading-results.md](references/reading-results.md): positions,
  curve segment types, SVG path conversion, arrowheads and label boxes.
- [references/gotchas.md](references/gotchas.md): every verified pitfall, with
  reproduction notes and source lines.
- [references/renderers-and-parsers.md](references/renderers-and-parsers.md):
  a short tour of `@msagl/parser`, `@msagl/renderer-svg`,
  `@msagl/renderer-webgl` and `@msagl/drawing`.

## Validating Cracktro graph changes

For changes in Cracktro's source checkout, run the focused graph tests:

```sh
node --test skills/cracktro/graph/
```

For deck work, use the scaffolded graph or diagram CLI, preview the result and
run the deck's documented checks; do not add `@msagl/core` as a deck dependency.
