# Edge routing

Upstream `@msagl/core` 1.1.25 API; not a deck entry point ([SKILL.md](../SKILL.md)). Source paths are relative to msagljs `modules/core/src/` at `51ec8f71`.

- Configure on `settings.commonSettings.edgeRoutingSettings` (`routing/EdgeRoutingSettings.ts`).
- `layoutGeomGraph` routes every edge with `curve == null` after placing nodes; `routeEdges(gg, edges, cancelToken)` routes only the given edges (`layout/driver.ts:148`).

## Modes (`routing/EdgeRoutingMode.ts`)

| Mode | Value | What it does | When to use |
|---|---|---|---|
| `Spline` | 0 | Visibility-graph shortest paths through padded obstacles, smoothed into Béziers (`SplineRouter`). Avoids nodes. | Force or MDS layouts with up to about 300 nodes. The best-looking option outside layered layout. |
| `SplineBundling` | 1 | `SplineRouter` plus `BundleRouter`, a metro-map style that merges parallel paths. | Dense graphs (more edges than about 3 × nodes) with up to about 300 nodes. Needs non-overlapping nodes. |
| `StraightLine` | 2 | Centre-to-centre segments clipped at node boundaries. Crosses nodes. | More than 3000 nodes, or as a fallback. |
| `SugiyamaSplines` | 3 | Splines routed inside the layered algorithm through virtual nodes, with label slots. | Always, with `SugiyamaLayoutSettings`. With any other settings class, `routeEdges` falls through to a default `SplineRouter`. |
| `Rectilinear` | 4 | Orthogonal routing with rounded corners. | Flowcharts and circuit-like graphs. |
| `RectilinearToCenter` | 5 | Not handled by the `routeEdges` switch: it falls through to the default `SplineRouter`. | Avoid. |
| `None` | 6 | No curves. | Node positions only. Don't add edge labels (see [gotchas](gotchas.md#labels-need-curves)). |
| `Sleeve` | 7 | A constrained Delaunay triangulation over the obstacles, with shortest paths through "sleeves" of triangles (`routing/sleeveRouter.ts`). Faster than `Spline` on medium graphs. | Force layouts with 300–3000 nodes, with `smoothCorners = true`. Throws if nodes overlap. |

`routeEdges` dispatches on the mode (`layout/driver.ts:148-162`):

- `Rectilinear` → `routeRectilinearEdges`
- `Spline` / `SplineBundling` → `routeSplines`
- `StraightLine` → `straightLineEdgePatcher`
- `Sleeve` → `routeSleeveEdges`
- any other mode except `None` → `new SplineRouter(gg, edges).run()`

Edge labels are placed afterwards in every case.

## `EdgeRoutingSettings` fields

| Field | Default | Recommended | Notes |
|---|---|---|---|
| `EdgeRoutingMode` | `Spline` (`SugiyamaSplines` on `SugiyamaLayoutSettings`) | See [SKILL.md](../SKILL.md) | Setting `SplineBundling` creates `bundlingSettings` if missing (L77). |
| `Padding` | 2 | 4 | The "tight" padding around node boundaries: the minimum gap between an edge and a node. Used by Spline, bundling and Sleeve. |
| `PolylinePadding` | 1 | 2 | The extra "loose" padding for the visibility graph. Larger values give rounder detours. |
| `ConeAngle` | 30° (radians) | keep | Spanner cone angle for the visibility graph. Smaller values are more accurate and slower. |
| `bundlingSettings` | `undefined` | `null` unless bundling | **Sticky**: `SplineRouter` bundles whenever it is set, whatever the mode (`routing/splineRouter.ts:200-206`, L1307). |
| `smoothCorners` | false | true for Sleeve | Sleeve only. Turns corner polylines into smooth curves. |
| `RouteMultiEdgesAsBundles` | true | keep | Parallel edges get separated, fanned curves. |
| `SimpleSelfLoopsForParentEdgesThreshold` | 200 | keep | |
| `IncrementalRoutingThreshold` | 5 000 000 | keep | |
| `KeepOriginalSpline` | false | | |

Rectilinear ignores `Padding`: `routeEdges` calls `routeRectilinearEdges(gg, edges, token)` with `nodePadding = 1`, `cornerFitRadius = 3`, `edgeSeparation = 3`; call it yourself to change them (`layout/driver.ts:308`).

## Bundling (`routing/BundlingSettings.ts`)

```js
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.SplineBundling // creates bundlingSettings
s.commonSettings.edgeRoutingSettings.bundlingSettings.EdgeSeparation = 2
```

| Field | Default | Notes |
|---|---|---|
| `EdgeSeparation` | 0.5 | Gap between edges in a bundle. **Use ~2**; 0.5 looks like one strand. |
| `InkImportance` | 0.01 | Higher values merge more aggressively (less ink). |
| `PathLengthImportance` | 500 | Higher values keep edges closer to their shortest paths. |
| `CapacityOverflowCoefficient` | 1000 | The penalty for overfull channels. |
| `MaxHubRadius` / `MinHubRadius` | 50 / 0.1 | The size of the junctions where bundles split. |
| `HubRepulsionImportance` / `BundleRepulsionImportance` | 100 / 100 | |
| `AngleThreshold` | π/4 | |
| `UseCubicBezierSegmentsInsideOfHubs` | false | |
| `RotateBundles` | false | |
| `HighestQuality` | true | Set it to `false` for speed. |
| `KeepOverlaps` | false | |
| `StopAfterShortestPaths` | false | Debugging aid. |

- Overlapping padded boundaries make bundling silently return no curves ([gotchas](gotchas.md#bundling-silently-gives-up-on-overlaps)). FastIncremental and MDS remove overlaps by default; check `curve == null` afterwards.
- Cost: 0.5 s / 200 nodes, 3 s / 1k (force); 6.6 s / 1k (layered). Keep bundling for small, dense graphs.

## Two-phase layout and re-routing

Lay out once, then route without moving nodes:

```js
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.None
gg.layoutSettings = s
layoutGeomGraph(gg)                                   // positions only
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.Spline
routeEdges(gg, Array.from(gg.deepEdges), null)        // curves now
```

After moving a node, re-route only its edges:

```js
node.center = new Point(x, y)
const touched = [...node.outEdges(), ...node.inEdges(), ...node.selfEdges()]
for (const e of touched) e.requireRouting()           // clears curve + smoothedPolyline
routeEdges(gg, touched, null)
```

Both verified against 1.1.25. `routeEdges` doesn't update `gg.boundingBox`; call `gg.pumpTheBoxToTheGraphWithMargins()` if nodes moved.

## Arrowheads (`layout/core/arrowhead.ts`)

- An edge is directed when `ge.targetArrowhead` and/or `ge.sourceArrowhead` is set.
- `Arrowhead.length` defaults to 5; use `max(6, 5 × strokeWidth)` (8 at a 1.5 px stroke).
- Routing trims the curve by `length`: `curve.end` is the base, `targetArrowhead.tipPosition` the tip on the node boundary (source end: `curve.start`, `sourceArrowhead.tipPosition`).
- `@msagl/renderer-svg` draws a 25° apex triangle (`modules/renderer-svg/src/svgCreator.ts:169`); Cracktro's graph engine renders deck arrowheads.

## Edge labels

- Size labels up front: `new GeomLabel(edge.label, Rectangle.mkPP(new Point(0, 0), new Point(w, h)))`.
- `SugiyamaSplines` reserves a slot per label (best result); other modes place labels beside the curve afterwards (`EdgeLabelPlacement`).
- Read `geomEdge.label.center` or `.boundingBox`.
- Every labelled edge needs a curve ([gotchas](gotchas.md#labels-need-curves)).
