# Renderers and parsers (brief)

This skill focuses on `@msagl/core` as a layout engine. The other packages are
optional.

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

If you draw the graph yourself (canvas, SVG, WebGL), depend only on
`@msagl/core`. Read positions and curves as described in
[reading-results](reading-results.md).
