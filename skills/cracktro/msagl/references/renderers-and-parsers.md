# Renderers and parsers (brief)

Upstream packages, listed for context only: Cracktro uses only `@msagl/core` as its pinned engine. Never add these as deck dependencies; decks use `CracktroGraph` or the static diagram tool ([SKILL.md](../SKILL.md)).

| Package | What it gives you |
|---|---|
| `@msagl/parser` | `parseDot`, `parseJSON`, `parseTXT`, `parseJGF`, `graphToJSON`, `loadGraphFromFile`, `loadGraphFromUrl`. They produce a `Graph` with `DrawingGraph` attributes (labels, shapes, `rankdir`). DOT `digraph` edges get arrowheads. |
| `@msagl/drawing` | Visual attributes on top of the logical graph: `DrawingGraph`, `DrawingNode`, `DrawingEdge`, `Color`, `ShapeEnum`, `ArrowTypeEnum`, `RankEnum`, plus interactive editing (`LayoutEditor`, `IncrementalDragger`). |
| `@msagl/renderer-svg` | `new RendererSvg(container)`, `setGraph(graph, options)`, `getSvgString()`. It creates geometry from `DrawingNode` text measurements, runs layout, and writes SVG. Arrowheads use a 25° apex (`svgCreator.ts:169`). |
| `@msagl/renderer-webgl` | `Renderer` (deck.gl based) for large graphs, with `SearchControl` and `initLayoutWorker`. |
| `@msagl/renderer-common` | Shared `LayoutOptions` and `layoutGraph` / `layoutGraphOnWorker` (`src/layout.ts`). |

`LayoutOptions`: `layoutType` (`'Sugiyama LR'`, `'Sugiyama TB'`, `'Sugiyama BT'`, `'Sugiyama RL'`, `'IPsepCola'`, `'MDS'`), `edgeRoutingMode`, `smoothCorners`.

- Omitted `layoutType`: layered for directed graphs ≤ 2001 nodes and ≤ 4000 edges, else `FastIncrementalLayoutSettings`.
- Omitted `edgeRoutingMode`: `SugiyamaSplines` for layered, **`Sleeve`** otherwise (`renderer-common/src/layout.ts` `resolveLayoutSettings`).
- The renderer skips the spacing, arrowhead and MDS-scale fixes in [SKILL.md](../SKILL.md#recommended-settings).
