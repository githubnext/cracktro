---
name: msagljs
description: Configure Microsoft Automatic Graph Layout for JavaScript (@msagl/core) so graphs look good by default - layered, MDS and force layouts, spline, bundled, sleeve, straight and rectilinear edge routing, arrowheads, edge labels, worker-based layout of graphs with thousands to tens of thousands of nodes, and reading positions and curves back for custom rendering.
license: MIT
---

# msagljs layout configuration

Use this skill when code builds a graph layout with
[msagljs](https://github.com/microsoft/msagljs) (`@msagl/core`), especially when
MSAGL is used only as a layout engine and the app draws the result itself.

Everything here was verified against `@msagl/core` 1.1.25, whose `src/` matches
msagljs `main` at commit `51ec8f71`. Source citations point to
`modules/core/src/` in that repository. Every code sample was run against the
published npm package, and the recommended defaults were judged by rendering
real outputs to PNG.

## Start with the recommended defaults

[`examples/good-defaults.mjs`](examples/good-defaults.mjs) is a dependency-free
module (apart from `@msagl/core`) that takes plain JSON and returns plain JSON,
so it runs unchanged in a Web Worker:

```js
import {layoutGraph, resultToSvg} from './good-defaults.mjs'

const result = layoutGraph({
  directed: true,
  nodes: [{id: 'a', width: 80, height: 28}, {id: 'b', width: 80, height: 28}],
  edges: [{source: 'a', target: 'b', label: {width: 50, height: 14}}],
})
// result: {width, height, nodes: [{id, x, y, width, height}],
//          edges: [{source, target, path: 'M… C…', arrow: [[x,y]×3], label?: {x, y}}]}
// Screen coordinates (y-down, top-left at 0,0); edges keep input order.
```

Copy it, or reproduce its choices.

### Layout and routing by graph size

The thresholds come from measured timings and visual comparisons:

| Graph | Layout | Edge routing | Typical time |
|---|---|---|---|
| Directed, ≤ 1000 nodes and ≤ 2000 edges | Layered (Sugiyama). Switch TB → LR when the result is more than 2× wider than tall (≤ 500 nodes). | `SugiyamaSplines` (routed inside the layered layout, with label slots) | 1k nodes: 0.45 s |
| Any, ≤ 300 nodes | Force (`FastIncrementalLayoutSettings`) | `Spline`; `SplineBundling` when edges > 3 × nodes | 150 nodes: 0.25 s |
| Any, ≤ 3000 nodes | Force | `Sleeve` with `smoothCorners` | 1.5k nodes: 2.5 s |
| ≤ 5000 nodes | Force | `StraightLine` | 5k nodes: 1.7 s |
| > 5000 nodes | MDS (`MdsLayoutSettings`), with the scale pinned to about 3 × node height | `StraightLine` | 10k nodes: 2.1 s; 20k nodes: 6.9 s |

Timings are Node 26 on an Apple-silicon laptop.

Always pick the best-looking option the time budget allows; when layout can run offline, the time budget rarely
forces a worse look. Preference order:

1. Edge bundling (`SplineBundling`) always on, for every graph: with layered (Sugiyama) layout for anything directed
   or hierarchical, and with force or MDS otherwise. Fix spacing rather than disabling it when it fails.
2. `Rectilinear` only for known orthogonal scenarios: circuit, wiring or hardware schematics, swimlane, BPMN or
   flowchart-style process diagrams, UML-style boxes and grid-aligned panels.
3. Unbundled `SugiyamaSplines` or `Spline` only when bundling cannot route the graph.
4. `StraightLine` last: only when nothing else finishes in time, or as the error fallback below.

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
   already canceled. To cancel, run layout in a Worker and call
   `worker.terminate()`.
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
- [examples/quick-start.mjs](examples/quick-start.mjs): the smallest
  configured layered layout.

## Validating changes

Run samples against the real package in a scratch directory, not in the
consuming repository:

```sh
mkdir -p /tmp/msagl-play && cd /tmp/msagl-play && npm init -y >/dev/null && npm i @msagl/core@1.1.25
cp <skill>/examples/*.mjs . && node quick-start.mjs
```

Judge a configuration by rendering it, for example with `resultToSvg` from
`good-defaults.mjs` plus a headless browser screenshot. Don't judge it by
reading numbers.
