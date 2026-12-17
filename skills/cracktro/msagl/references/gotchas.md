# Gotchas

This is an upstream API reference for Cracktro's pinned engine, not a deck
integration recipe. For deck work, scaffold Cracktro and use
[`graph.md`](../../graph.md) or [`diagram-layout.md`](../../diagram-layout.md);
do not install or bundle `@msagl/core` directly.

Each item below was reproduced against `@msagl/core` 1.1.25 in Node. Source
paths are relative to `modules/core/src/` (msagljs `51ec8f71`).

## Coordinates are y-up

- **What happens:** `layoutGeomGraph` returns mathematical coordinates. With
  `LayerDirectionEnum.TB`, the first layer has the **largest** y: in the test
  pipeline, the source node sat at y = 542 and the sink at y = 23.
- **Fix:** flip with `bb.top - y`, or call
  `layoutGraphWithSugiayma(gg, null, true)` for layered layouts.

## `SugiyamaLayoutSettings.NodeSeparation` is getter-only

- **What happens:** `s.NodeSeparation = 20` throws `Cannot set property
  NodeSeparation of #<SugiyamaLayoutSettings> which has only a getter`
  (`layout/layered/sugiyamaLayoutSettings.ts:39`).
- **Fix:** use `s.commonSettings.NodeSeparation = 20`.
- **Related:** `LayerSeparation` silently clamps values below 30 up to 30
  (L134).

## CancelToken is ignored

Tracked upstream in [microsoft/msagljs#176](https://github.com/microsoft/msagljs/issues/176).

- **What happens:** a `CancelToken` whose `canceled` was already `true`
  before the call did not stop layered layout (a 66 s run completed) or force
  layout.
- **Fix:** cancel by running layout in a worker and calling `terminate()` (see
  [performance-and-workers](performance-and-workers.md#run-layout-in-a-web-worker)).

## PivotMDS overwrites the scale

Tracked upstream in [microsoft/msagljs#177](https://github.com/microsoft/msagljs/issues/177).

- **What happens:** `PivotMDS.run` sets `settings.ScaleX = settings.ScaleY =
  200` (`layout/mds/pivotMDS.ts:51`), so whatever you configure, layouts come
  out huge (an average edge is about 200 units long).
- **Fix:** pin the accessors on the instance with `Object.defineProperty` (see
  [layout-settings](layout-settings.md#pinning-the-mds-scale)).

## `bundlingSettings` is sticky

- **What happens:** setting `EdgeRoutingMode = SplineBundling` creates
  `edgeRoutingSettings.bundlingSettings`
  (`routing/EdgeRoutingSettings.ts:77`). Switching the mode back to `Spline`
  doesn't clear it. `routeSplines` passes `ers.bundlingSettings` to
  `SplineRouter` (`routing/splineRouter.ts:1307`), which also picks it up from
  the graph's layout settings (L200-206) and bundles whenever it is non-null.
- **Fix:** set `ers.bundlingSettings = null` for every non-bundled mode.

## Bundling silently gives up on overlaps

- **What happens:** if the padded node boundaries overlap, `BundleRouter.run`
  sets `Status = Overlaps` and returns
  (`routing/spline/bundling/BundleRouter.ts:88-91`). Every edge ends up with
  no curve (18 of 18 in the test) and nothing is thrown.
- **Fix:**
  - Use a layout with overlap removal.
  - Keep `Padding` modest.
  - Check afterwards for `e.curve == null`, and fall back to straight
    `LineSegment.mkPP(source.center, target.center)` or re-route with `Spline`
    (after `bundlingSettings = null`).

## Sleeve throws on overlaps

- **What happens:** with overlapping node boundaries, `EdgeRoutingMode.Sleeve`
  throws from the constrained Delaunay triangulation (`CdtTriangle.mkSSSD`).
  `Spline`, `StraightLine` and `Rectilinear` still route in the same
  situation.
- **Fix:** catch the error, switch to `StraightLine` (or `Spline` for small
  graphs), call `requireRouting()`, and run `routeEdges` again.

## Labels need curves

- **What happens:** if a labelled edge has no curve (mode `None`, or skipped by
  bundling), `EdgeLabelPlacement` throws `Cannot read properties of undefined
  (reading 'edgePoints')` from inside `layoutGeomGraph` or `routeEdges`.
- **Fix:** don't attach `GeomLabel`s when routing is `None`. When bundling,
  make sure overlaps are impossible.

## `AspectRatio` is a no-op

Tracked upstream in [microsoft/msagljs#178](https://github.com/microsoft/msagljs/issues/178).

- **What happens:** `SugiyamaLayoutSettings.AspectRatio` is stored but never
  applied. `StretchToDesiredAspectRatio`
  (`layout/layered/layeredLayout.ts:504`) has no caller.
- **Fix:** to control shape, pick `layerDirection`. The recommended defaults
  lay out TB and re-run with LR when the result is more than 2× wider than
  tall. Separately, layouts with an aspect ratio beyond 1:50 get straight
  edges automatically (L76, L139).

## Layered layout on non-DAGs is very slow

- **What happens:** the driver auto-picks layered layout for any directed
  graph with up to 2000 nodes and 4000 edges (`layout/driver.ts`
  `figureOutSettings`). A 2k-node cyclic network then took 66 s.
- **Fix:** choose settings explicitly. Use layered layout only for mostly
  acyclic graphs with up to about 1000 nodes.

## `EdgeRoutingSettings` JSON loses `Sleeve`

Tracked upstream in [microsoft/msagljs#175](https://github.com/microsoft/msagljs/issues/175).

- **What happens:** `EdgeRoutingSettings.toJSON()` with `Sleeve` serialises
  `edgeRoutingMode: 0`, and `fromJSON` restores `Spline`.
- **Related:** `@msagl/parser`'s `graphToJSON`/`parseJSON` also drop
  `geomGraph.layoutSettings` (noted in
  `modules/renderer-common/src/layout.ts`).
- **Fix:** send your own option object to workers, not serialised settings.

## Default arrowheads and bundles look weak

- **Arrowheads:** `Arrowhead.length` defaults to 5, which reads as a smudge at
  1.5 px strokes. Use `max(6, 5 × strokeWidth)`.
- **Bundles:** `BundlingSettings.EdgeSeparation` defaults to 0.5, so each
  bundle collapses into one line. Use about 2.

## Console noise

`SplineRouter` and `SleeveRouter` call `console.time`/`console.timeEnd`
unconditionally. Stub them out in workers or tests if the noise matters.

## Only unrouted edges are routed

- **What happens:** `layoutGeomGraph` routes only edges with
  `curve == null`, and `routeEdges` assumes the same.
- **Fix:** after moving nodes, call `e.requireRouting()` on the affected edges
  before `routeEdges`, then `gg.pumpTheBoxToTheGraphWithMargins()` to refresh
  the bounding box.

## The upstream skill says Sleeve isn't published

- **What happens:** msagljs ships its own `skills/msagljs` notes, which say
  Sleeve routing isn't on npm. In fact `EdgeRoutingMode.Sleeve` (7) and
  `routeSleeveEdges` are both in the 1.1.25 `dist`, and they work.
- **Fix:** none needed; use Sleeve as documented here.
