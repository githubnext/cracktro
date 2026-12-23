---
name: cracktro-msagl
description: Use Cracktro's scaffolded graph and diagram tools, which use the vendored MSAGL layout engine; choose layouts and routing and understand the engine's verified gotchas.
license: MIT
metadata:
    keywords: MSAGL, graph layout, diagram tools, routing, settings, msagljs
---

# MSAGL layout through Cracktro

Vendored `@msagl/core` 1.1.28 (msagljs `ac3b12ee`). Upstream snippets **not deck APIs**.

- Discover `.github/cracktro.md` ([setup.md](../setup.md)); run `node <skill-dir>/scaffold.mjs --with graph`. Graph use or `--with graph` copies pinned `graph.js`, `msagl.js` and license.
- Large/explorable → [graph.md](../graph.md). Static → [diagram-layout.md](../diagram-layout.md). Never install/bundle MSAGL or renderers in decks. No custom worker/viewer.
- Precompute known graphs: `node <skill-dir>/graph/layout.mjs <graph.json> --out <deck>/assets/graphs/<name>.layout.cgl [--check]`.
- [graph-layout.md](../graph-layout.md#choosing-layout-and-routing): directed/hierarchical → layered; stalled → MDS. Force only for undirected. Keep bundling. Rectilinear only for orthogonal diagrams. No deck-side routing fallback.

## References

| Need | Load |
|---|---|
| Geometry, entry points, layout fields and defaults | [references/layout-settings.md](references/layout-settings.md) |
| Routing modes, moves, arrowheads and labels | [references/edge-routing.md](references/edge-routing.md) |
| Benchmarks to 20k nodes, memory, workers | [references/performance-and-workers.md](references/performance-and-workers.md) |
| Positions, curves, SVG, arrowhead/label boxes | [references/reading-results.md](references/reading-results.md) |
| Pitfalls, reproductions, source lines | [references/gotchas.md](references/gotchas.md) |
| `@msagl/parser`, `renderer-svg`, `renderer-webgl`, `drawing` (context only) | [references/renderers-and-parsers.md](references/renderers-and-parsers.md) |

## Upstream layout and routing by size

Historical [1.1.25 benchmarks](references/performance-and-workers.md), not current timings.

| Graph | Layout | Edge routing | Typical time |
|---|---|---|---|
| Directed, ≤ 1000 nodes and ≤ 2000 edges | Layered (Sugiyama); TB → LR when > 2× wider than tall (≤ 500 nodes) | `SugiyamaSplines` (with label slots) | 1k nodes: 0.45 s |
| Any, ≤ 300 nodes | Force (`FastIncrementalLayoutSettings`) | `Spline`; `SplineBundling` when edges > 3 × nodes | 150 nodes: 0.25 s |
| Any, ≤ 3000 nodes | Force | `Sleeve` with `smoothCorners` | 1.5k nodes: 2.5 s |
| ≤ 5000 nodes | Force | `StraightLine` | 5k nodes: 1.7 s |
| > 5000 nodes | MDS (`MdsLayoutSettings`), scale set to ~3 × node height | `StraightLine` | 10k: 2.1 s; 20k: 6.9 s |

## Recommended settings

`h` = median node height.

- Layered `NodeSeparation` ≈ 0.75 h via `commonSettings`; `LayerSeparation` ≈ 1.5 h (minimum 30). Force: keep 20.
- `edgeRoutingSettings.Padding = 4` (default 2); `PolylinePadding = 2` (default 1).
- `Arrowhead.length = max(6, 5 × strokeWidth)` (default 5 too small at 1.5 px). Draw trimmed `curve.end` → `targetArrowhead.tipPosition`.
- Bundled → `bundlingSettings.EdgeSeparation = 2` (default 0.5 merges strands). Otherwise `bundlingSettings = null`.
- Nodes: rounded rectangles sized to text, `CurveFactory.mkRectangleWithRoundedCorners(w, h, r, r, center)`, `r = min(6, h/4)`.
- Engine layout error → `StraightLine`, `requireRouting()`, retry `routeEdges`. Still missing curve → `LineSegment`.

## Must-know gotchas

[Changes since 1.1.25](references/gotchas.md).

1. Y-up → `top - y`. Only `layoutGraphWithSugiayma(gg, null, true)` returns screen coordinates.
2. Back to `Spline` → clear sticky `bundlingSettings` to `null`.
3. Bundling tolerates overlapping padding; `Sleeve` may throw on overlapping obstacles.
4. Label without curve (`None`/unrouted) → possible `reading 'edgePoints'`.
5. Large cyclic/undirected → force or MDS.

## Validation

- Cracktro source checkout: `node --test skills/cracktro/graph/`.
- Decks: scaffolded graph/diagram CLI → preview → checks.
