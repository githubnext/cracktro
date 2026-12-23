---
keywords: MSAGL, gotchas, version changes, cancellation, routing failures, troubleshooting
---

# Gotchas

Upstream `@msagl/core` 1.1.28 (`modules/core/src/`, `ac3b12ee`). Not deck API ([SKILL.md](../SKILL.md)).

## Changes since 1.1.25

- Layered and fast incremental throw on `CancelToken` cancellation. Cracktro terminates busy synchronous workers on abort; they can't process messages.
- Layered: writable `NodeSeparation`, stretching `AspectRatio`. PivotMDS: direct `ScaleX`/`ScaleY`; remove accessor overrides. [Layout settings](layout-settings.md).
- Inspect actual routes: overlapping padding no longer blocks all routing; failed bundling retries unbundled splines.
- `EdgeRoutingSettings` JSON preserves `Sleeve`; don't assume parsers preserve all settings.
- Router timing and diagnostic logs are off by default.

## Coordinates are y-up

- `layoutGeomGraph` + `LayerDirectionEnum.TB` → first layer **largest** y (test pipeline: source y = 542, sink y = 23).
- Flip `bb.top - y`; layered → `layoutGraphWithSugiayma(gg, null, true)`.

## `bundlingSettings` is sticky

- `EdgeRoutingMode = SplineBundling` creates `edgeRoutingSettings.bundlingSettings` (`routing/EdgeRoutingSettings.ts:77`). `Spline` retains it. `SplineRouter` reads `routeSplines` arguments (`routing/splineRouter.ts:1307`) and graph settings (L200-206). Non-null → bundle.
- Non-bundled modes → `ers.bundlingSettings = null`.

## Sleeve throws on overlaps

- Overlap → `Sleeve` throws during constrained Delaunay triangulation (`CdtTriangle.mkSSSD`). `Spline`, `StraightLine`, `Rectilinear` still route.
- Catch → `StraightLine` (small graph: `Spline`), `requireRouting()`, retry `routeEdges`.

## Labels need curves

- Missing curve → `EdgeLabelPlacement` risks `Cannot read properties of undefined (reading 'edgePoints')` in `layoutGeomGraph`/`routeEdges`.
- Routing `None` → no `GeomLabel`s.

## Layered layout on non-DAGs is very slow

- Directed ≤2000 nodes / ≤4000 edges → auto-layered (`layout/driver.ts` `figureOutSettings`).
- Set explicitly. Layered only for mostly acyclic graphs ≤~1000 nodes.

## Weak defaults

- Override `Arrowhead.length` 5 and `BundlingSettings.EdgeSeparation` 0.5 per [SKILL.md](../SKILL.md#recommended-settings).

## Only unrouted edges are routed

- `layoutGeomGraph` and `routeEdges` route only edges with `curve == null`.
- Node moved → affected edges `e.requireRouting()` → `routeEdges` → `gg.pumpTheBoxToTheGraphWithMargins()` for fresh bounds.
