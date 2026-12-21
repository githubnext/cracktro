# Gotchas

Upstream `@msagl/core` 1.1.28 behavior; not a deck entry point ([SKILL.md](../SKILL.md)). Source paths are relative to msagljs `modules/core/src/` at `ac3b12ee`.

## Changes since 1.1.25

- Layered and fast incremental layouts check `CancelToken` and throw on cancellation. Cracktro still terminates its worker on abort: a busy synchronous layout cannot process a cancellation message.
- Layered `NodeSeparation` is writable and `AspectRatio` stretches the layout. PivotMDS respects `ScaleX` and `ScaleY` directly; remove any accessor overrides. See [layout settings](layout-settings.md).
- Overlapping padded boundaries no longer leave the entire graph unrouted. If bundling fails, MSAGL tries unbundled splines. Inspect the routes, not just the requested mode.
- `EdgeRoutingSettings` JSON preserves `Sleeve`. This does not mean graph parsers preserve all layout settings.
- Router timing and diagnostic logs are off by default.

## Coordinates are y-up

- `layoutGeomGraph` returns mathematical coordinates: with `LayerDirectionEnum.TB` the first layer has the **largest** y (source y = 542, sink y = 23 in the test pipeline).
- Fix: `bb.top - y`, or `layoutGraphWithSugiayma(gg, null, true)` for layered layouts.

## `bundlingSettings` is sticky

- `EdgeRoutingMode = SplineBundling` creates `edgeRoutingSettings.bundlingSettings` (`routing/EdgeRoutingSettings.ts:77`); switching back to `Spline` does not clear it. `routeSplines` passes it to `SplineRouter` (`routing/splineRouter.ts:1307`), which also reads it from the graph's layout settings (L200-206) and bundles whenever it is non-null.
- Fix: `ers.bundlingSettings = null` for every non-bundled mode.

## Sleeve throws on overlaps

- With overlapping boundaries, `Sleeve` throws from the constrained Delaunay triangulation (`CdtTriangle.mkSSSD`). `Spline`, `StraightLine` and `Rectilinear` still route.
- Fix: catch, switch to `StraightLine` (or `Spline` for small graphs), `requireRouting()`, `routeEdges` again.

## Labels need curves

- A labelled edge without a curve can make `EdgeLabelPlacement` throw `Cannot read properties of undefined (reading 'edgePoints')` inside `layoutGeomGraph` or `routeEdges`.
- Fix: no `GeomLabel`s with routing `None`.

## Layered layout on non-DAGs is very slow

- The driver auto-picks layered for any directed graph up to 2000 nodes / 4000 edges (`layout/driver.ts` `figureOutSettings`).
- Fix: set settings explicitly; layered only for mostly acyclic graphs up to ~1000 nodes.

## Weak defaults

- `Arrowhead.length` 5 and `BundlingSettings.EdgeSeparation` 0.5 look weak; use the values in [SKILL.md](../SKILL.md#recommended-settings).

## Only unrouted edges are routed

- `layoutGeomGraph` and `routeEdges` route only edges with `curve == null`.
- Fix: after moving nodes, `e.requireRouting()` on affected edges before `routeEdges`, then `gg.pumpTheBoxToTheGraphWithMargins()` to refresh the bounding box.
