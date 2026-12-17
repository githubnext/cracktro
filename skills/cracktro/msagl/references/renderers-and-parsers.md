# Renderers and parsers (brief)

This is an upstream package reference for Cracktro's pinned engine, not a deck
integration recipe. For deck work, scaffold Cracktro and use
[`graph.md`](../../graph.md) or [`diagram-layout.md`](../../diagram-layout.md);
do not install or bundle `@msagl/core` or another MSAGL renderer directly.

Cracktro uses `@msagl/core` only as its pinned layout engine; these other
upstream packages are listed for context, not as deck dependencies.

| Package | What it gives you |
|---|---|
| `@msagl/parser` | `parseDot`, `parseJSON`, `parseTXT`, `parseJGF`, `graphToJSON`, `loadGraphFromFile`, `loadGraphFromUrl`. They produce a `Graph` with `DrawingGraph` attributes (labels, shapes, `rankdir`). DOT `digraph` edges get arrowheads. |
| `@msagl/drawing` | Visual attributes on top of the logical graph: `DrawingGraph`, `DrawingNode`, `DrawingEdge`, `Color`, `ShapeEnum`, `ArrowTypeEnum`, `RankEnum`, plus interactive editing (`LayoutEditor`, `IncrementalDragger`). |
| `@msagl/renderer-svg` | `new RendererSvg(container)`, `setGraph(graph, options)`, `getSvgString()`. It creates geometry from `DrawingNode` text measurements, runs layout, and writes SVG. Arrowheads use a 25° apex (`svgCreator.ts:169`). |
| `@msagl/renderer-webgl` | `Renderer` (deck.gl based) for large graphs, with `SearchControl` and `initLayoutWorker`. |
| `@msagl/renderer-common` | Shared `LayoutOptions` and `layoutGraph` / `layoutGraphOnWorker` (`src/layout.ts`). |

`LayoutOptions` takes these fields:

- `layoutType`: one of `'Sugiyama LR'`, `'Sugiyama TB'`, `'Sugiyama BT'`,
  `'Sugiyama RL'`, `'IPsepCola'` or `'MDS'`.
- `edgeRoutingMode`
- `smoothCorners`

When `layoutType` is omitted, renderer-common picks layered layout for
directed graphs with up to 2001 nodes and 4000 edges, and
`FastIncrementalLayoutSettings` otherwise. When `edgeRoutingMode` is omitted,
it uses `SugiyamaSplines` for layered layout and **`Sleeve`** for everything
else (`renderer-common/src/layout.ts` `resolveLayoutSettings`). These are
reasonable defaults, but the renderer doesn't apply the spacing, arrowhead or
MDS-scale fixes from [SKILL.md](../SKILL.md). Configure `geomGraph.layoutSettings`
yourself when the look matters.

Cracktro deck code uses `CracktroGraph` or the static diagram tool. The
upstream geometry details in
[reading-results](reading-results.md) explain the engine internals.
