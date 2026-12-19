---
name: cracktro-msagl
description: Use Cracktro's scaffolded graph and diagram tools, which use the vendored MSAGL layout engine; choose layouts and routing and understand the engine's verified gotchas.
license: MIT
---

# MSAGL layout through Cracktro

Low-level reference for Cracktro's vendored MSAGL engine (`@msagl/core` 1.1.25, msagljs `51ec8f71`). Upstream snippets here explain engine behavior; they are **not deck entry points**.

- Deck work goes through Cracktro: after discovering `.github/cracktro.md` ([setup.md](../setup.md)), run `node <skill-dir>/scaffold.mjs --with graph`, then use [graph.md](../graph.md) (large or explorable graphs) or [diagram-layout.md](../diagram-layout.md) (static diagrams).
- The scaffold copies the pinned `graph.js`, `msagl.js` and license when the deck uses graphs or `--with graph` is given.
- Never install or bundle `@msagl/core` (or any MSAGL renderer) in a deck, and never build a separate MSAGL worker or viewer.
- Precompute known graphs: `node <skill-dir>/graph/layout.mjs <graph.json> --out <deck>/assets/graphs/<name>.layout.cgl [--check]`.
- Deck layout/routing preference order: [graph-layout.md](../graph-layout.md#choosing-layout-and-routing) (layered for directed/hierarchical, force only for undirected networks, MDS when layered can't finish; keep bundling; rectilinear only for orthogonal diagrams; no deck-side worker or routing fallback).

## References

| Need | Load |
|---|---|
| Geometry graph, node boundaries, entry points, Sugiyama / MDS / FastIncremental fields and defaults | [references/layout-settings.md](references/layout-settings.md) |
| Routing modes, bundling, sleeve, rectilinear, re-routing after moves, arrowheads, edge labels | [references/edge-routing.md](references/edge-routing.md) |
| Benchmarks to 20k nodes, memory, Cracktro's worker path | [references/performance-and-workers.md](references/performance-and-workers.md) |
| Positions, curve segment types, SVG path conversion, arrowhead and label boxes | [references/reading-results.md](references/reading-results.md) |
| Every verified pitfall with reproduction notes and source lines | [references/gotchas.md](references/gotchas.md) |
| `@msagl/parser`, `renderer-svg`, `renderer-webgl`, `drawing` (context only) | [references/renderers-and-parsers.md](references/renderers-and-parsers.md) |

## Upstream layout and routing by size

Explains the engine; deck settings follow graph-layout.md. Node 26, Apple-silicon laptop.

| Graph | Layout | Edge routing | Typical time |
|---|---|---|---|
| Directed, ≤ 1000 nodes and ≤ 2000 edges | Layered (Sugiyama); TB → LR when > 2× wider than tall (≤ 500 nodes) | `SugiyamaSplines` (with label slots) | 1k nodes: 0.45 s |
| Any, ≤ 300 nodes | Force (`FastIncrementalLayoutSettings`) | `Spline`; `SplineBundling` when edges > 3 × nodes | 150 nodes: 0.25 s |
| Any, ≤ 3000 nodes | Force | `Sleeve` with `smoothCorners` | 1.5k nodes: 2.5 s |
| ≤ 5000 nodes | Force | `StraightLine` | 5k nodes: 1.7 s |
| > 5000 nodes | MDS (`MdsLayoutSettings`), scale pinned to ~3 × node height | `StraightLine` | 10k: 2.1 s; 20k: 6.9 s |

## Recommended settings

Relative to median node height `h`:

- Layered `NodeSeparation` ≈ 0.75 h, via `commonSettings`. `LayerSeparation` ≈ 1.5 h (values < 30 clamp to 30). Force keeps its default 20.
- `edgeRoutingSettings.Padding = 4` (default 2); `PolylinePadding = 2` (default 1).
- `Arrowhead.length = max(6, 5 × strokeWidth)` (default 5 is too small at 1.5 px). The curve is trimmed by that length: draw from `curve.end` (base) to `targetArrowhead.tipPosition` (tip).
- `bundlingSettings.EdgeSeparation = 2` (default 0.5 merges a bundle into one strand). In every other mode set `bundlingSettings = null`.
- Nodes: rounded rectangles sized to text, `CurveFactory.mkRectangleWithRoundedCorners(w, h, r, r, center)`, `r = min(6, h/4)`.
- Fallback: catch layout errors, switch to `StraightLine`, `requireRouting()`, `routeEdges` again; give any edge still without a curve a straight `LineSegment`.

## Must-know gotchas

Reproduced against 1.1.25; details in [references/gotchas.md](references/gotchas.md).

1. Coordinates are y-up; flip with `top - y`. Only `layoutGraphWithSugiayma(gg, null, true)` returns screen coordinates.
2. `SugiyamaLayoutSettings.NodeSeparation` is getter-only (assigning throws); use `commonSettings.NodeSeparation`.
3. `CancelToken` is ignored by layered and force layouts. Cracktro's viewer worker handles cancellation; do not add a second worker in deck code.
4. PivotMDS overwrites `ScaleX`/`ScaleY` with 200; pin with `Object.defineProperty` ([layout-settings](references/layout-settings.md#pinning-the-mds-scale)).
5. `bundlingSettings` is sticky: switching back to `Spline` still bundles. Set it to `null`.
6. Bundling and Sleeve need non-overlapping nodes: bundling silently leaves every edge without a curve; Sleeve throws a CDT error.
7. Edge labels need curves: with `None` or unrouted edges, label placement throws `reading 'edgePoints'`.
8. `SugiyamaLayoutSettings.AspectRatio` does nothing; use LR for wide DAGs.
9. Layered layout of large cyclic or undirected graphs is very slow (2k nodes: 66 s); use force or MDS for non-DAGs.
10. `EdgeRoutingSettings.toJSON` loses `Sleeve` (round-trips to `Spline`).

## Validation

- Cracktro source checkout: `node --test skills/cracktro/graph/`.
- Decks: use the scaffolded graph or diagram CLI, preview, run the deck's checks; never add `@msagl/core` as a deck dependency.
