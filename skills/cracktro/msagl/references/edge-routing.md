# Edge routing

This is an upstream API reference for Cracktro's pinned engine, not a deck
integration recipe. For deck work, scaffold Cracktro and use
[`graph.md`](../../graph.md) or [`diagram-layout.md`](../../diagram-layout.md);
do not install or bundle `@msagl/core` directly.

Source paths are relative to `modules/core/src/` (msagljs `51ec8f71` /
`@msagl/core` 1.1.25).

Routing is configured on
`settings.commonSettings.edgeRoutingSettings` (`routing/EdgeRoutingSettings.ts`).
`layoutGeomGraph` routes every edge whose `curve` is `null` after placing the
nodes. `routeEdges(gg, edges, cancelToken)` routes only the given edges
(`layout/driver.ts:148`).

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

Rectilinear routing ignores `Padding`. `routeEdges` calls
`routeRectilinearEdges(gg, edges, token)` with `nodePadding = 1`,
`cornerFitRadius = 3` and `edgeSeparation = 3`. To change them, call
`routeRectilinearEdges` yourself (`layout/driver.ts:308`).

## Bundling (`routing/BundlingSettings.ts`)

```js
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.SplineBundling // creates bundlingSettings
s.commonSettings.edgeRoutingSettings.bundlingSettings.EdgeSeparation = 2
```

| Field | Default | Notes |
|---|---|---|
| `EdgeSeparation` | 0.5 | The gap between edges inside a bundle. **Set it to about 2**: at 0.5 a bundle looks like a single thick strand. |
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

Bundling preconditions and failure mode: `BundleRouter.run` checks whether the
padded node boundaries overlap. If they do, it sets `Status = Overlaps` and
returns without any curves (`routing/spline/bundling/BundleRouter.ts:88-91`),
silently. Use a layout that removes overlaps (FastIncremental and MDS do this by
default), then check for edges with `curve == null` afterwards.

Cost: 0.5 s for 200 nodes and 3 s for 1k nodes (force layout); 6.6 s for 1k
nodes (layered). Keep bundling for small, dense graphs.

## Two-phase layout and re-routing

Lay out nodes once, then try different routing modes without moving them:

```js
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.None
gg.layoutSettings = s
layoutGeomGraph(gg)                                   // positions only
s.commonSettings.edgeRoutingSettings.EdgeRoutingMode = EdgeRoutingMode.Spline
routeEdges(gg, Array.from(gg.deepEdges), null)        // curves now
```

After dragging a node, move it and re-route only its edges:

```js
node.center = new Point(x, y)
const touched = [...node.outEdges(), ...node.inEdges(), ...node.selfEdges()]
for (const e of touched) e.requireRouting()           // clears curve + smoothedPolyline
routeEdges(gg, touched, null)
```

Both patterns were verified against 1.1.25. `routeEdges` doesn't update
`gg.boundingBox`; call `gg.pumpTheBoxToTheGraphWithMargins()` if nodes moved.

## Arrowheads (`layout/core/arrowhead.ts`)

- An edge is directed when `ge.targetArrowhead` and/or `ge.sourceArrowhead` is
  set.
- `Arrowhead.length` defaults to 5. Use `max(6, 5 × strokeWidth)`: 8 looks
  right at a 1.5 px stroke.
- After routing, the curve is trimmed by `length` at that end. So
  `curve.end` is the arrowhead's base and `targetArrowhead.tipPosition` is its
  tip, on the node boundary. For a source arrowhead, use `curve.start` and
  `sourceArrowhead.tipPosition`.
- Draw a triangle from base to tip. `@msagl/renderer-svg` uses a 25° apex angle
  (`modules/renderer-svg/src/svgCreator.ts:169`). Cracktro's graph engine
  provides the arrowhead rendering for deck work.

## Edge labels

- Give the label its size up front:
  `new GeomLabel(edge.label, Rectangle.mkPP(new Point(0, 0), new Point(w, h)))`.
- With `SugiyamaSplines`, the layered layout reserves a slot for each label,
  and that gives the best result.
- With any other mode, `EdgeLabelPlacement` places labels next to the routed
  curve after routing.
- Read the result from `geomEdge.label.center` or `.boundingBox`.
- Every labelled edge must have a curve, or label placement throws. Leave
  labels off when routing is `None`.
