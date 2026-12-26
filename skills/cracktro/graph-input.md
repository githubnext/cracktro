---
keywords: graph input, nodes, edges, clusters, layout format, node icons, state badges
---

# Graph input, clusters and layout format

Rules: [graph.md](graph.md).

## Input

`{ nodes?, edges, directed? }` or a bare edge list `[[source, target, label?], …]`.

- Node: an id string, or `{ id, label?, group?, color?, shape?, image?, mascot?, icon?, iconMode?, state?, evidence?, w?, h?, data?, parent? }`.
  - Shapes: `box` (default), `round`, `ellipse`, `circle`, `diamond`, `point`.
  - `group` → palette color; `color` overrides. Keep ≤ 8 groups.
- **Avatar** `image`: URL (e.g. `https://avatars.githubusercontent.com/u/<id>?s=96`).
  Default `shape: "circle"`, cover crop, `mediaSize` square (40 units). MSAGL routes to
  circle, ignores label below; increase `layerSep` for clearance.
- **Mascot** `mascot: "mona" | "ducky" | "waypoint" | "tusk" | "pip" | "patch" | "beacon" | "howl"`: bundled `assets/avatars/<name>.jpg` (`CracktroGraph.MASCOTS`), resolved beside `graph.js` even in precomputed layouts. Explicit `image` wins; unknown mascot → diagnostic, plain node.
- **Icon** `icon`: [semantic ID](icons.md) such as `ci.build` or `dev.docker`,
  or existing `CracktroDeck.aw.icons` name (`pr`, `issue`, `repo`, `person`, `copilot`).
  For example `{ id: "runner", icon: "ci.runner", state: "running", iconMode: "symbolic" }`.
  `box`/`round` → widen, prefix label. `circle`/`ellipse`/`diamond` → fill centre.
  Unknown → warning, no icon. `image` wins.
- **Evidence** `evidence`: `CracktroDeck.evidence` config (`{ kind, title, lines, first, href, … }`).
  Dashed border, pointer; click or Enter on selection → Show evidence. Invalid → warning,
  plain node. `normalize` drops non-objects with diagnostic.
- Edge: `[source, target, label?]` or `{ source, target, label?, group?, directed? }`. Unknown ids create nodes unless `strict: true`.
- `normalize()` never throws; it drops or merges entries and lists changes in `diagnostics`.

## Clusters

`clusters` makes nested MSAGL subgraphs.

- Give clusters unique `id`, optional `label`. Set `parent` on nested clusters and member nodes.
- Connect leaf ids only. Cross-cluster routes use parent graph.
- Layout JSON and `.cgl` carry `clusters: [{ id, parent?, label, x, y, w, h }]`; both renderers draw the frames.

```json
{
  "clusters": [
    { "id": "factory", "label": "Factory" },
    { "id": "repo-a", "parent": "factory", "label": "Repository A" },
    { "id": "repo-b", "parent": "factory", "label": "Repository B" }
  ],
  "nodes": [
    { "id": "people", "parent": "repo-a" },
    { "id": "runner", "parent": "repo-b" }
  ],
  "edges": [["people", "runner"]]
}
```

- Runnable example: `node <skill-dir>/graph/layout.mjs <skill-dir>/graph/clusters-example.json --out clusters.layout.cgl`.
- `graph/diagram.mjs` accepts the same hierarchy for automatic placement (frames in JSON, SVG and layout-only output). Fixed placement does not accept clusters.
- MSAGL models clusters as nested `Graph` nodes; the pinned API has no `Subgraph` class or caller-created cluster-boundary port.

## Layout format

`{ format: "cracktro-graph-layout", version: 1, key, options, engine: { name, version, algorithm, routing, ms }, directed, bbox: { x, y, w, h }, nodes, edges, diagnostics }`

- Node: `{ id, x, y, w, h, shape, label, group?, color?, image?, icon?, state?, iconMode?, evidence?, data? }`; `x`, `y` are the center, y grows downward. Media fields and optional state/mode join `key` only when a graph uses them (existing keys unchanged).
- Edge: `{ source, target, d, arrow?, label?, lx?, ly?, group? }`. `d` uses only `M`, `L`, `C`, `Z`. `arrow` is `[baseX, baseY, tipX, tipY]`.
- `validateLayout()` rejects anything else. Other tools may produce this plain JSON.

**Packed `.cgl`** (same layout, binary):

- Bytes `CGLB`, container version byte `1`, three zero bytes, little-endian u32 length, JSON header (all non-numeric fields: `key`, `options`, `engine`, ids, labels, groups, section sizes).
- Four LEB128-varint sections: node columns (x, y as deltas, w, h, shape, group); edge columns (source, target, arrow flag, op count); path ops (`M`/`L`/`C`/`Z`, one byte each); path coordinates (zigzag deltas, arrowheads included).
- Coordinates are integers in precision units; the default round trip reproduces the JSON exactly and `isStale` reads the same `key`.
- `decodeLayout` returns a layout whose edges build `d` lazily, plus typed `paths` that `edgeGeometry()` turns into WebGL buffers without strings.
- Only absolute `M`, `L`, `C`, `Z` paths pack (everything `layoutSync` writes).
