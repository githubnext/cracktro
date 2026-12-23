---
keywords: MSAGL, EdgeRoutingMode, splines, bundling, EdgeRoutingSettings
---

# Edge routing

Upstream `@msagl/core` 1.1.28 (`modules/core/src/`, `ac3b12ee`). Not deck API ([SKILL.md](../SKILL.md)).

- Configure on `settings.commonSettings.edgeRoutingSettings` (`routing/EdgeRoutingSettings.ts`).
- `layoutGeomGraph` → place nodes, route `curve == null`. `routeEdges(gg, edges, cancelToken)` → given edges only (`layout/driver.ts:148`).

## Modes (`routing/EdgeRoutingMode.ts`)

| Mode | Value | Behavior | Use |
|---|---|---|---|
| `Spline` | 0 | `SplineRouter`: shortest visibility paths around padded nodes, smoothed into Béziers. | Prefer for force/MDS up to ~300 nodes. |
| `SplineBundling` | 1 | `SplineRouter` + `BundleRouter` merge parallel paths. | Edges > ~3 × nodes, ≤ ~300 non-overlapping nodes. |
| `StraightLine` | 2 | Centre-to-centre, clipped at boundaries. Crosses nodes. | >3000 nodes or fallback. |
| `SugiyamaSplines` | 3 | Layered splines through virtual nodes with label slots. | Always with `SugiyamaLayoutSettings`; otherwise `routeEdges` defaults to `SplineRouter`. |
| `Rectilinear` | 4 | Orthogonal routing with rounded corners. | Flowcharts and circuit-like graphs. |
| `RectilinearToCenter` | 5 | `routeEdges` falls through to default `SplineRouter`. | Avoid. |
| `None` | 6 | No curves. | Node positions only. Don't add edge labels (see [gotchas](gotchas.md#labels-need-curves)). |
| `Sleeve` | 7 | Shortest paths through constrained Delaunay triangles (`routing/sleeveRouter.ts`); faster than `Spline` at medium sizes. | Force, 300–3000 nodes, `smoothCorners = true`. Throws on overlap. |

`routeEdges` dispatches on the mode (`layout/driver.ts:148-162`):

- `Rectilinear` → `routeRectilinearEdges`
- `Spline` / `SplineBundling` → `routeSplines`
- `StraightLine` → `straightLineEdgePatcher`
- `Sleeve` → `routeSleeveEdges`
- any other mode except `None` → `new SplineRouter(gg, edges).run()`

All modes → place labels last.

## `EdgeRoutingSettings` fields

| Field | Default | Recommended | Notes |
|---|---|---|---|
| `EdgeRoutingMode` | `Spline` (`SugiyamaSplines` on `SugiyamaLayoutSettings`) | See [SKILL.md](../SKILL.md) | Setting `SplineBundling` creates `bundlingSettings` if missing (L77). |
| `Padding` | 2 | 4 | Minimum edge-node gap for Spline, bundling and Sleeve. |
| `PolylinePadding` | 1 | 2 | Extra visibility-graph padding; increase for rounder detours. |
| `ConeAngle` | 30° (radians) | keep | Reduce visibility spanner angle for accuracy over speed. |
| `bundlingSettings` | `undefined` | `null` unless bundling | **Sticky**: non-null → `SplineRouter` bundles regardless of mode (`routing/splineRouter.ts:200-206`, L1307). |
| `smoothCorners` | false | true for Sleeve | Sleeve only: corner polylines → curves. |
| `RouteMultiEdgesAsBundles` | true | keep | Fan parallel curves apart. |
| `SimpleSelfLoopsForParentEdgesThreshold` | 200 | keep | |
| `IncrementalRoutingThreshold` | 5 000 000 | keep | |
| `KeepOriginalSpline` | false | | |

Rectilinear ignores `Padding`. Override `routeEdges` defaults (`nodePadding = 1`, `cornerFitRadius = 3`, `edgeSeparation = 3`) via direct `routeRectilinearEdges(gg, edges, token)` call (`layout/driver.ts:308`).

## Bundling (`routing/BundlingSettings.ts`)

```js
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.SplineBundling // creates bundlingSettings
s.commonSettings.edgeRoutingSettings.bundlingSettings.EdgeSeparation = 2
```

| Field | Default | Notes |
|---|---|---|
| `EdgeSeparation` | 0.5 | Use ~2; 0.5 merges strands. |
| `InkImportance` | 0.01 | Increase → more merging. |
| `PathLengthImportance` | 500 | Increase → shorter paths. |
| `CapacityOverflowCoefficient` | 1000 | Overfull channel penalty. |
| `MaxHubRadius` / `MinHubRadius` | 50 / 0.1 | Bundle junction size. |
| `HubRepulsionImportance` / `BundleRepulsionImportance` | 100 / 100 | |
| `AngleThreshold` | π/4 | |
| `UseCubicBezierSegmentsInsideOfHubs` | false | |
| `RotateBundles` | false | |
| `HighestQuality` | true | Speed → `false`. |
| `KeepOverlaps` | false | |
| `StopAfterShortestPaths` | false | Debugging aid. |

- Overlapping padding → merge/dedupe. Bundling fails → `SplineRouter` tries plain splines. Preview shared trunks; `curve == null` → missing route.
- Cost: 0.5 s / 200 nodes, 3 s / 1k (force); 6.6 s / 1k (layered). Keep bundling for small, dense graphs.

## Two-phase layout and re-routing

Position once → route fixed nodes:

```js
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.None
gg.layoutSettings = s
layoutGeomGraph(gg)                                   // positions only
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.Spline
routeEdges(gg, Array.from(gg.deepEdges), null)        // curves now
```

Moved node → reroute incident edges only:

```js
node.center = new Point(x, y)
const touched = [...node.outEdges(), ...node.inEdges(), ...node.selfEdges()]
for (const e of touched) e.requireRouting()           // clears curve + smoothedPolyline
routeEdges(gg, touched, null)
```

After moves refresh `gg.boundingBox` via `gg.pumpTheBoxToTheGraphWithMargins()`, not `routeEdges`.

## Arrowheads (`layout/core/arrowhead.ts`)

- `ge.targetArrowhead` or `ge.sourceArrowhead` set → directed.
- `Arrowhead.length` defaults to 5; use `max(6, 5 × strokeWidth)` (8 at a 1.5 px stroke).
- Curve trimmed by `length`. Base → boundary tip: `curve.end` → `targetArrowhead.tipPosition` (source: `curve.start` → `sourceArrowhead.tipPosition`).
- `@msagl/renderer-svg` draws a 25° apex triangle (`modules/renderer-svg/src/svgCreator.ts:169`); Cracktro's graph engine renders deck arrowheads.

## Edge labels

- Size labels up front: `new GeomLabel(edge.label, Rectangle.mkPP(new Point(0, 0), new Point(w, h)))`.
- Prefer `SugiyamaSplines` label slots. Other modes → beside curve after routing (`EdgeLabelPlacement`).
- Read `geomEdge.label.center` or `.boundingBox`.
- Every labelled edge needs a curve ([gotchas](gotchas.md#labels-need-curves)).
