# Layout settings

This is an upstream API reference for Cracktro's pinned engine, not a deck
integration recipe. For deck work, scaffold Cracktro and use
[`graph.md`](../../graph.md) or [`diagram-layout.md`](../../diagram-layout.md);
do not install or bundle `@msagl/core` directly.

Source paths are relative to `modules/core/src/` in
[microsoft/msagljs](https://github.com/microsoft/msagljs) at `51ec8f71`. That
code is identical to the `@msagl/core` 1.1.25 package.

## Building the geometry graph

MSAGL keeps the logical graph (`Graph`, `Node`, `Edge`, `Label`) separate from
its geometry (`GeomGraph`, `GeomNode`, `GeomEdge`, `GeomLabel`). A geometry
object attaches itself to its logical object in its constructor, so creating it
is enough:

```js
import {Graph, Node, Edge, Label, GeomGraph, GeomNode, GeomEdge, GeomLabel,
  CurveFactory, Point, Rectangle, Arrowhead} from '@msagl/core'

const g = new Graph()
const gg = new GeomGraph(g)                       // attaches itself to g
const a = g.addNode(new Node('a'))
new GeomNode(a).boundaryCurve = CurveFactory.mkRectangleWithRoundedCorners(80, 28, 6, 6, new Point(0, 0))
const b = g.addNode(new Node('b'))
new GeomNode(b).boundaryCurve = CurveFactory.mkEllipse(40, 14, new Point(0, 0))
const edge = new Edge(a, b)                       // adds itself to the endpoints
const ge = new GeomEdge(edge)
ge.targetArrowhead = new Arrowhead()              // the edge is "directed" once it has an arrowhead
edge.label = new Label(edge)
new GeomLabel(edge.label, Rectangle.mkPP(new Point(0, 0), new Point(50, 14)))  // label size only
```

- **Node size is the boundary curve.** Measure your text first, then build a
  curve of that size centred anywhere. The layout moves it.
  - Boxes: `CurveFactory.mkRectangleWithRoundedCorners(w, h, rx, ry, center)`.
  - Ellipses: `mkEllipse(rx, ry, center)`.
  - Circles: `mkCircle(r, center)`.
  - Diamonds: `mkDiamond(w, h, center)`.
  - Any other closed `Curve` or `Polyline` also works.
- **Edge label boxes.** Construct `GeomLabel` with a `Rectangle` of the label's
  size, as in `GeomLabel(label, Rectangle.mkPP(...))`; that constructor
  argument is the label's bounding box. Labels are positioned only when the
  edge has a curve (see [gotchas](gotchas.md#labels-need-curves)).
- **Subgraphs.** Nest a `Graph` as a node and wrap it in its own `GeomGraph`.
  Each subgraph is laid out recursively, and its `layoutSettings` default to
  its parent's (`layout/driver.ts` `getSettingsFromAncestor`).
- **Disconnected components** are laid out one by one. They are then packed
  using `commonSettings.PackingAspectRatio` (default 1.5,
  `layout/commonLayoutSettings.ts`).
- **Self-loops and isolated nodes work**: both were verified in layered,
  force and MDS layouts.
- **Layout is deterministic**: `layoutGeomGraphDetailed` seeds its RNG with 1.

## Entry points (`layout/driver.ts`)

| Function | Use |
|---|---|
| `layoutGeomGraph(gg, cancelToken?)` | The main entry point. It picks the engine from `gg.layoutSettings`, lays out each component, packs them, routes unrouted edges, places labels, adds `gg.margins` (10 on each side), then shifts the bounding box so its bottom-left corner is at (0,0). |
| `routeEdges(gg, edges, cancelToken)` | Routes only the given edges, using the mode from `gg.layoutSettings.commonSettings.edgeRoutingSettings`, then places their labels. Call `e.requireRouting()` first to clear existing curves. |
| `layoutGraphWithSugiayma(gg, cancelToken, transformToScreen)` (sic, `layout/layered/layeredLayout.ts:52`) | Forces layered layout. With `transformToScreen = true` it flips the result into y-down screen space. |
| `layoutGraphWithMds(gg, cancelToken?)` (`layout/mds/pivotMDS.ts:11`) | Forces MDS layout. |
| `routeRectilinearEdges(gg, edges, cancelToken, nodePadding=1, cornerFitRadius=3, edgeSeparation=3)` | Orthogonal routing with explicit parameters. |
| `routeSleeveEdges(...)` (`routing/sleeveRouter.ts:900`) | Sleeve routing. `routeEdges` calls it for `EdgeRoutingMode.Sleeve`. |
| `geometryIsCreated(graph)`, `layoutIsCalculated(graph)` | Checks that every node has geometry, and that every node has geometry and every edge a curve. |

If `gg.layoutSettings` is unset, `figureOutSettings` picks
`FastIncrementalLayoutSettings` when the graph has more than 2000 nodes or
4000 edges. Otherwise it picks `SugiyamaLayoutSettings` when any edge has an
arrowhead, and `FastIncrementalLayoutSettings` when none does. Set the
settings explicitly instead: those thresholds are far too high for layered
layout of non-DAGs (see [performance](performance-and-workers.md)).

## Common settings (`layout/commonLayoutSettings.ts`)

Every settings class has a `commonSettings` object:

| Field | Default | Notes |
|---|---|---|
| `NodeSeparation` | 10 (20 for FastIncremental) | The minimum gap between nodes. On `SugiyamaLayoutSettings`, set it via `commonSettings` because the top-level property is getter-only. |
| `PackingAspectRatio` | 1.5 | The target shape when packing disconnected components. |
| `edgeRoutingSettings` | `new EdgeRoutingSettings()` | See [edge-routing.md](edge-routing.md). |

## Layered: `SugiyamaLayoutSettings` (`layout/layered/sugiyamaLayoutSettings.ts`)

Best for DAGs and flow charts. Edges keep a consistent direction, and with
`EdgeRoutingMode.SugiyamaSplines` (the default mode) the edges and their
labels are routed inside the layered algorithm, through virtual nodes. That
gives the best-looking curves and places labels in dedicated slots.

| Field | Default | Recommended | Notes |
|---|---|---|---|
| `commonSettings.NodeSeparation` | 10 | ≈ 0.75 × node height (20 for 28 px nodes) | The horizontal gap between nodes in the same layer. |
| `LayerSeparation` | 30 | ≈ 1.5 × node height (40) | The setter clamps values below 30 up to 30 (L134). |
| `layerDirection` | `LayerDirectionEnum.TB` | TB, or LR for wide graphs | Also `BT` and `RL`. |
| `commonSettings.edgeRoutingSettings.EdgeRoutingMode` | `SugiyamaSplines` | keep | Other modes route after layout and look worse: straight lines cross nodes and labels land in poor spots. `Rectilinear` is acceptable for flowcharts. |
| `MaxNumberOfPassesInOrdering` | 24 | lower (e.g. 8) for > 500 nodes | Crossing-reduction passes. |
| `BrandesThreshold` | 600 | keep | Above this node count the faster Brandes–Köpf x-coordinate assignment is used. |
| `NoGainAdjacentSwapStepsBound` / `NoGainStepsForOrderingMultiplier` | 5 / 1 | keep | Ordering heuristics. |
| `MinNodeWidth` / `MinNodeHeight` | 13.5 / 9 | keep | Applied to virtual nodes. |
| `LabelCornersPreserveCoefficient` | 0.1 | keep | |
| `GridSizeByX` / `GridSizeByY`, `SnapToGridByY` | 0 / None | | Grid snapping. |
| `verticalConstraints`, `horizontalConstraints` | empty | | Pin up/down order, same-layer membership and left-right order. Constraints switch edge routing to `Spline`. |
| `AspectRatio` | 0 | **does nothing** | `StretchToDesiredAspectRatio` (L504) is never called. Choose the direction instead. |

The layered layout also switches to straight edges automatically when the
result's aspect ratio is beyond 1:50 (`extremeAspectRatio`,
`layeredLayout.ts:76`, used at L139).

Auto-direction recipe (validated): lay out TB; if `boundingBox.width > 2 *
height`, lay out again with LR. An 80-node, 2-layer DAG went from 1930 × 678 to
1098 × 1048.

## Force: `FastIncrementalLayoutSettings` (`layout/incremental/iPsepColaSettings.ts`)

This class is exported as both `FastIncrementalLayoutSettings` and
`IPsepColaSetting` (`index.ts:86`). It is a stress-majorisation and force
layout with overlap removal. It produces compact layouts and suits general
networks up to about 5000 nodes. Its default edge routing mode is `Spline`.

| Field | Default | Notes |
|---|---|---|
| `commonSettings.NodeSeparation` | 20 | Good as is. |
| `AvoidOverlaps` | true | Keep it on: bundling and sleeve need non-overlapping nodes. |
| `maxIterations` / `minorIterations` | 100 / 3 | Lower these for speed on large graphs. |
| `projectionIterations` | 5 | Iterations of the overlap-constraint projection. |
| `repulsiveForceConstant` / `attractiveForceConstant` | 1 / 1 | Raise repulsion to spread the graph out. |
| `gravity` | 1 | Pull towards the centre. |
| `interComponentForces` | true | |
| `approximateRepulsion` | true | Barnes–Hut style approximation. Keep it on. |
| `initialStepSize` / `decay` / `friction` | 1.4 / 0.9 / 0.8 | Convergence. |
| `displacementThreshold` | 0.1 | The convergence threshold. |
| `logScaleEdgeForces` | true | |
| `approximateRouting` | true | |
| `clusterMargin`, `clusterGravity`, `attractiveInterClusterForceConstant` | 10, 1, 1 | Settings for subgraphs (clusters). |

`IPsepColaSetting.CreateFastIncrementalLayoutSettings()` returns a preset for
interactive layout. It gave similar results and timings in the benchmarks.

## MDS: `MdsLayoutSettings` (`layout/mds/mDSLayoutSettings.ts`)

Pivot MDS with overlap removal. It is the fastest layout for very large graphs
(10k nodes in about 2 s).

| Field | Default | Notes |
|---|---|---|
| `PivotNumber` | 50 | The number of pivots. More pivots are slower and more accurate. |
| `IterationsWithMajorization` | 30 | Stress-majorisation refinement. It runs only below `_callIterationsWithMajorizationThreshold` (2000 nodes). |
| `ScaleX`, `ScaleY` | 100 | **Overwritten with 200 by `PivotMDS.run`** (`pivotMDS.ts:51`). |
| `Exponent` | -2 | The distance weighting exponent. |
| `RotationAngle` | 0 | Degrees. |
| `removeOverlaps` | true | Keep it on. |
| `AdjustScale` | false | |
| `commonSettings.NodeSeparation` | 10 | |

### Pinning the MDS scale

Because PivotMDS assigns 200 to the scale, an average edge ends up 200 units
long, whatever you configure. A 150-node network came out 4454 × 3311 units.
`ScaleX`/`ScaleY` are accessors on the prototype, so shadow them on the
instance:

```js
const s = new MdsLayoutSettings()
const scale = Math.max(40, 3 * nodeHeight) // ≈ 3 × node height looks right
for (const k of ['ScaleX', 'ScaleY']) Object.defineProperty(s, k, {get: () => scale, set() {}, configurable: true})
```

With a scale of 80 and 26 px nodes, the same graph came out 1823 × 1363 and
looked well spaced. `layoutGeomGraph` passes `edgeLength = () => 1`, and the
result is normalised to the average edge length, so per-edge lengths have no
effect through this entry point.
