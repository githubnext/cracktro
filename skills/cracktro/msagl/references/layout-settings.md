---
keywords: MSAGL, layout settings, GeomGraph, layered, PivotMDS, geometry
---

# Layout settings

Upstream `@msagl/core` 1.1.28, [microsoft/msagljs](https://github.com/microsoft/msagljs) `modules/core/src/` at `ac3b12ee`. Not deck API ([SKILL.md](../SKILL.md)).

## Building the geometry graph

Construct logical `Graph`, `Node`, `Edge`, `Label` first. Geometry constructors attach matching `GeomGraph`, `GeomNode`, `GeomEdge`, `GeomLabel`.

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

- Node size = boundary curve, built at measured text size, centred anywhere: `CurveFactory.mkRectangleWithRoundedCorners(w, h, rx, ry, center)`, `mkEllipse(rx, ry, center)`, `mkCircle(r, center)`, `mkDiamond(w, h, center)`, or any closed `Curve`/`Polyline`.
- Pass label `Rectangle` to `GeomLabel`; placement requires curve ([gotchas](gotchas.md#labels-need-curves)).
- Subgraph → nest `Graph` node + `GeomGraph`. Recursive layout inherits `layoutSettings` (`layout/driver.ts` `getSettingsFromAncestor`).
- Disconnected components → separate layout, pack via `commonSettings.PackingAspectRatio` (1.5).
- Self-loops and isolated nodes work in layered, force and MDS.
- Deterministic: `layoutGeomGraphDetailed` seeds its RNG with 1.

## Entry points (`layout/driver.ts`)

| Function | Use |
|---|---|
| `layoutGeomGraph(gg, cancelToken?)` | Layout via `gg.layoutSettings`, pack components, route missing curves, place labels, add `gg.margins` (10 per side), shift bottom-left to (0,0). |
| `routeEdges(gg, edges, cancelToken)` | Route and label given edges via `gg.layoutSettings.commonSettings.edgeRoutingSettings`. Clear curves first with `e.requireRouting()`. |
| `layoutGraphWithSugiayma(gg, cancelToken, transformToScreen)` (sic, `layout/layered/layeredLayout.ts:52`) | Force layered; `transformToScreen = true` flips to y-down. |
| `layoutGraphWithMds(gg, cancelToken?)` (`layout/mds/pivotMDS.ts:11`) | Forces MDS layout. |
| `routeRectilinearEdges(gg, edges, cancelToken, nodePadding=1, cornerFitRadius=3, edgeSeparation=3)` | Orthogonal routing with explicit parameters. |
| `routeSleeveEdges(...)` (`routing/sleeveRouter.ts:900`) | Sleeve routing. `routeEdges` calls it for `EdgeRoutingMode.Sleeve`. |
| `geometryIsCreated(graph)`, `layoutIsCalculated(graph)` | Check all node geometries; latter also requires all edge curves. |

Set `gg.layoutSettings` explicitly for [performance](performance-and-workers.md). Otherwise `figureOutSettings` picks Sugiyama for ≤2000 nodes, ≤4000 edges and any arrowhead (too permissive for non-DAGs); FastIncremental otherwise.

## Common settings (`layout/commonLayoutSettings.ts`)

| Field | Default | Notes |
|---|---|---|
| `NodeSeparation` | 10 (20 for FastIncremental) | Minimum node gap. Layered setter forwards to `commonSettings.NodeSeparation`. |
| `PackingAspectRatio` | 1.5 | Target shape for disconnected components. |
| `edgeRoutingSettings` | `new EdgeRoutingSettings()` | See [edge-routing.md](edge-routing.md). |

## Layered: `SugiyamaLayoutSettings` (`layout/layered/sugiyamaLayoutSettings.ts`)

DAGs/flowcharts → keep `SugiyamaSplines`: virtual nodes, dedicated label slots.

| Field | Default | Recommended | Notes |
|---|---|---|---|
| `commonSettings.NodeSeparation` | 10 | ≈ 0.75 × node height (20 for 28 px nodes) | Same-layer horizontal gap. |
| `LayerSeparation` | 30 | ≈ 1.5 × node height (40) | Clamped minimum 30 (L134). |
| `layerDirection` | `LayerDirectionEnum.TB` | TB, or LR for wide graphs | Also `BT` and `RL`. |
| `commonSettings.edgeRoutingSettings.EdgeRoutingMode` | `SugiyamaSplines` | keep | Other modes route after layout and look worse; `Rectilinear` is acceptable for flowcharts. |
| `MaxNumberOfPassesInOrdering` | 24 | lower (e.g. 8) for > 500 nodes | Crossing-reduction passes. |
| `BrandesThreshold` | 600 | keep | More nodes → faster Brandes–Köpf x assignment. |
| `NoGainAdjacentSwapStepsBound` / `NoGainStepsForOrderingMultiplier` | 5 / 1 | keep | Ordering heuristics. |
| `MinNodeWidth` / `MinNodeHeight` | 13.5 / 9 | keep | Applied to virtual nodes. |
| `LabelCornersPreserveCoefficient` | 0.1 | keep | |
| `GridSizeByX` / `GridSizeByY`, `SnapToGridByY` | 0 / None | | Grid snapping. |
| `verticalConstraints`, `horizontalConstraints` | empty | | Pin up/down order, same-layer membership and left-right order. Constraints switch edge routing to `Spline`. |
| `AspectRatio` | 0 | Positive target width / height | Stretches node spacing along one axis, accounting for rotated layer directions. Zero disables stretching. |

- Aspect ratio beyond 1:50 → straight edges automatically (`extremeAspectRatio`, `layeredLayout.ts:76`, used at L139).
- Auto-direction (validated): lay out TB; if `boundingBox.width > 2 * height`, re-run LR (80-node 2-layer DAG: 1930 × 678 → 1098 × 1048).

## Force: `FastIncrementalLayoutSettings` (`layout/incremental/iPsepColaSettings.ts`)

Exported as `FastIncrementalLayoutSettings` and `IPsepColaSetting` (`index.ts:86`). Stress-majorisation + force with overlap removal; compact; general networks up to ~5000 nodes. Default routing `Spline`.

| Field | Default | Notes |
|---|---|---|
| `commonSettings.NodeSeparation` | 20 | Keep. |
| `AvoidOverlaps` | true | Keep for readability and Sleeve. |
| `maxIterations` / `minorIterations` | 100 / 3 | Large graphs → lower for speed. |
| `projectionIterations` | 5 | Overlap-constraint projections. |
| `repulsiveForceConstant` / `attractiveForceConstant` | 1 / 1 | Raise repulsion for spread. |
| `gravity` | 1 | Pull towards the centre. |
| `interComponentForces` | true | |
| `approximateRepulsion` | true | Barnes–Hut style approximation. Keep it on. |
| `initialStepSize` / `decay` / `friction` | 1.4 / 0.9 / 0.8 | Convergence. |
| `displacementThreshold` | 0.1 | The convergence threshold. |
| `logScaleEdgeForces` | true | |
| `approximateRouting` | true | |
| `clusterMargin`, `clusterGravity`, `attractiveInterClusterForceConstant` | 10, 1, 1 | Settings for subgraphs (clusters). |

`IPsepColaSetting.CreateFastIncrementalLayoutSettings()` is an interactive preset with similar results and timings.

## MDS: `MdsLayoutSettings` (`layout/mds/mDSLayoutSettings.ts`)

Pivot MDS with overlap removal; fastest for very large graphs (10k nodes ≈ 2 s).

| Field | Default | Notes |
|---|---|---|
| `PivotNumber` | 50 | More pivots → slower, more accurate. |
| `IterationsWithMajorization` | 30 | Stress refinement only below `CallIterationsWithMajorizationThreshold` (2000 nodes). |
| `ScaleX`, `ScaleY` | 200 | Both honored. |
| `Exponent` | -2 | Distance weighting. |
| `RotationAngle` | 0 | Degrees. |
| `removeOverlaps` | true | Keep it on. |
| `AdjustScale` | false | |
| `commonSettings.NodeSeparation` | 10 | |

### Setting the MDS scale

```js
const s = new MdsLayoutSettings()
s.ScaleX = s.ScaleY = Math.max(40, 3 * nodeHeight)
```

- Scale 80 with 26 px nodes: 1823 × 1363, well spaced.
- `layoutGeomGraph` uses `edgeLength = () => 1`, normalizes to mean length. Per-edge lengths ignored.
