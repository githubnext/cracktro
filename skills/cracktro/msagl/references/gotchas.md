# Gotchas

Upstream `@msagl/core` 1.1.25 behavior, each reproduced in Node; not a deck entry point ([SKILL.md](../SKILL.md)). Source paths are relative to msagljs `modules/core/src/` at `51ec8f71`.

## Coordinates are y-up

- `layoutGeomGraph` returns mathematical coordinates: with `LayerDirectionEnum.TB` the first layer has the **largest** y (source y = 542, sink y = 23 in the test pipeline).
- Fix: `bb.top - y`, or `layoutGraphWithSugiayma(gg, null, true)` for layered layouts.

## `SugiyamaLayoutSettings.NodeSeparation` is getter-only

- `s.NodeSeparation = 20` throws `Cannot set property NodeSeparation of #<SugiyamaLayoutSettings> which has only a getter` (`layout/layered/sugiyamaLayoutSettings.ts:39`).
- Fix: `s.commonSettings.NodeSeparation = 20`.
- Related: `LayerSeparation` silently clamps values below 30 to 30 (L134).

## CancelToken is ignored

[microsoft/msagljs#176](https://github.com/microsoft/msagljs/issues/176)

- A `CancelToken` already `canceled` before the call did not stop layered (a 66 s run completed) or force layout.
- Fix: run layout in a worker and `terminate()` it — Cracktro's graph worker already does ([performance-and-workers](performance-and-workers.md#cracktro-worker-and-precompute-path)).

## PivotMDS overwrites the scale

[microsoft/msagljs#177](https://github.com/microsoft/msagljs/issues/177)

- `PivotMDS.run` sets `settings.ScaleX = settings.ScaleY = 200` (`layout/mds/pivotMDS.ts:51`): layouts come out huge (average edge ≈ 200 units) whatever you configure.
- Fix: pin the accessors on the instance ([layout-settings](layout-settings.md#pinning-the-mds-scale)).

## `bundlingSettings` is sticky

- `EdgeRoutingMode = SplineBundling` creates `edgeRoutingSettings.bundlingSettings` (`routing/EdgeRoutingSettings.ts:77`); switching back to `Spline` does not clear it. `routeSplines` passes it to `SplineRouter` (`routing/splineRouter.ts:1307`), which also reads it from the graph's layout settings (L200-206) and bundles whenever it is non-null.
- Fix: `ers.bundlingSettings = null` for every non-bundled mode.

## Bundling silently gives up on overlaps

- With overlapping padded boundaries, `BundleRouter.run` sets `Status = Overlaps` and returns (`routing/spline/bundling/BundleRouter.ts:88-91`): every edge has no curve (18 of 18 in the test), nothing thrown.
- Fix: use a layout with overlap removal, keep `Padding` modest, check `e.curve == null` afterwards and fall back to `LineSegment.mkPP(source.center, target.center)` or re-route with `Spline` (after `bundlingSettings = null`).

## Sleeve throws on overlaps

- With overlapping boundaries, `Sleeve` throws from the constrained Delaunay triangulation (`CdtTriangle.mkSSSD`). `Spline`, `StraightLine` and `Rectilinear` still route.
- Fix: catch, switch to `StraightLine` (or `Spline` for small graphs), `requireRouting()`, `routeEdges` again.

## Labels need curves

- A labelled edge without a curve (mode `None`, or skipped by bundling) makes `EdgeLabelPlacement` throw `Cannot read properties of undefined (reading 'edgePoints')` inside `layoutGeomGraph` or `routeEdges`.
- Fix: no `GeomLabel`s with routing `None`; when bundling, make overlaps impossible.

## `AspectRatio` is a no-op

[microsoft/msagljs#178](https://github.com/microsoft/msagljs/issues/178)

- `SugiyamaLayoutSettings.AspectRatio` is stored, never applied: `StretchToDesiredAspectRatio` (`layout/layered/layeredLayout.ts:504`) has no caller.
- Fix: choose `layerDirection` (TB, re-run LR when > 2× wider than tall). Separately, aspect ratios beyond 1:50 get straight edges automatically (L76, L139).

## Layered layout on non-DAGs is very slow

- The driver auto-picks layered for any directed graph up to 2000 nodes / 4000 edges (`layout/driver.ts` `figureOutSettings`); a 2k-node cyclic network took 66 s.
- Fix: set settings explicitly; layered only for mostly acyclic graphs up to ~1000 nodes.

## `EdgeRoutingSettings` JSON loses `Sleeve`

[microsoft/msagljs#175](https://github.com/microsoft/msagljs/issues/175)

- `toJSON()` with `Sleeve` writes `edgeRoutingMode: 0`; `fromJSON` restores `Spline`. `@msagl/parser`'s `graphToJSON` / `parseJSON` also drop `geomGraph.layoutSettings` (`modules/renderer-common/src/layout.ts`).
- Fix: send your own option object to workers, not serialised settings.

## Weak defaults

- `Arrowhead.length` 5 and `BundlingSettings.EdgeSeparation` 0.5 look weak; use the values in [SKILL.md](../SKILL.md#recommended-settings).

## Console noise

- `SplineRouter` and `SleeveRouter` call `console.time` / `console.timeEnd` unconditionally; stub them in workers or tests if needed.

## Only unrouted edges are routed

- `layoutGeomGraph` and `routeEdges` route only edges with `curve == null`.
- Fix: after moving nodes, `e.requireRouting()` on affected edges before `routeEdges`, then `gg.pumpTheBoxToTheGraphWithMargins()` to refresh the bounding box.

## Sleeve is published

- msagljs's own `skills/msagljs` notes say Sleeve is not on npm; in fact `EdgeRoutingMode.Sleeve` (7) and `routeSleeveEdges` are in the 1.1.25 `dist` and work.
