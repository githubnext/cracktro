---
keywords: MSAGL, renderers, parsers, upstream packages, dependencies
---

# Renderers and parsers (brief)

Cracktro pins only `@msagl/core`. Never add upstream deck dependencies; use `CracktroGraph` or static diagrams ([SKILL.md](../SKILL.md)).

| Package | API |
|---|---|
| `@msagl/parser` | `parseDot`, `parseJSON`, `parseTXT`, `parseJGF`, `graphToJSON`, `loadGraphFromFile`, `loadGraphFromUrl`. Parsed `Graph` + `DrawingGraph` attributes (labels, shapes, `rankdir`). DOT `digraph` → arrowheads. |
| `@msagl/drawing` | Visuals: `DrawingGraph`, `DrawingNode`, `DrawingEdge`, `Color`, `ShapeEnum`, `ArrowTypeEnum`, `RankEnum`. Editing: `LayoutEditor`, `IncrementalDragger`. |
| `@msagl/renderer-svg` | `new RendererSvg(container)`, `setGraph(graph, options)`, `getSvgString()`. `DrawingNode` text metrics → geometry → layout → SVG. Arrowhead apex 25° (`svgCreator.ts:169`). |
| `@msagl/renderer-webgl` | `Renderer` (deck.gl based) for large graphs, with `SearchControl` and `initLayoutWorker`. |
| `@msagl/renderer-common` | Shared `LayoutOptions` and `layoutGraph` / `layoutGraphOnWorker` (`src/layout.ts`). |

`LayoutOptions`: `layoutType` (`'Sugiyama LR'`, `'Sugiyama TB'`, `'Sugiyama BT'`, `'Sugiyama RL'`, `'IPsepCola'`, `'MDS'`), `edgeRoutingMode`, `smoothCorners`.

- Omitted `layoutType`: layered for directed graphs ≤ 2001 nodes and ≤ 4000 edges, else `FastIncrementalLayoutSettings`.
- Omitted `edgeRoutingMode`: `SugiyamaSplines` for layered, **`Sleeve`** otherwise (`renderer-common/src/layout.ts` `resolveLayoutSettings`).
- Renderer skips [spacing, arrowhead and MDS-scale fixes](../SKILL.md#recommended-settings).
