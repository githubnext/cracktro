# Graph input, clusters and layout format

Part of [graph.md](graph.md). Shared rules live there.

## Input

`{ nodes?, edges, directed? }` or a bare edge list `[[source, target, label?], …]`.

- Node: an id string, or `{ id, label?, group?, color?, shape?, image?, mascot?, icon?, evidence?, w?, h?, data?, parent? }`.
  - Shapes: `box` (default), `round`, `ellipse`, `circle`, `diamond`, `point`.
  - `group` picks a palette color; `color` overrides it. Keep groups ≤ 8 so the palette stays distinguishable.
- **Avatar** `image`: a URL (e.g. `https://avatars.githubusercontent.com/u/<id>?s=96`). Defaults to `shape: "circle"`, cropped to cover; label sits below. Media nodes are `mediaSize` (default 40) units square so MSAGL routes to the circle. Labels below are not obstacles: leave `layerSep` room.
- **Mascot** `mascot: "mona" | "ducky" | "waypoint" | "tusk" | "pip" | "patch" | "beacon" | "howl"`: bundled `assets/avatars/<name>.jpg` (`CracktroGraph.MASCOTS`), resolved beside `graph.js` even in precomputed layouts. Explicit `image` wins; unknown mascot → diagnostic, plain node.
- **Octicon** `icon`: a Cracktro Octicon name (`CracktroDeck.aw.icons`, e.g. `pr`, `issue`, `repo`, `person`, `copilot`). In `box`/`round` it sits before the label and widens the node; in `circle`/`ellipse`/`diamond` it fills the centre. Unknown names warn and draw nothing. `image` wins over `icon`.
- **Evidence** `evidence`: a `CracktroDeck.evidence` config (`{ kind, title, lines, first, href, … }`). Dashed border, pointer cursor; click or Enter on the selected node opens Show evidence. Invalid config warns (node stays plain); `normalize` drops a non-object `evidence` with a diagnostic.
- Edge: `[source, target, label?]` or `{ source, target, label?, group?, directed? }`. Unknown ids create nodes unless `strict: true`.
- `normalize()` never throws; it drops or merges entries and lists changes in `diagnostics`.

## Clusters

`clusters` makes nested MSAGL subgraphs.

- Cluster: unique `id`, optional `label`, optional `parent` cluster id. Nodes pick their cluster with `parent`.
- Edges still name leaf-node ids; MSAGL routes cross-cluster edges as part of the parent graph.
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

- Node: `{ id, x, y, w, h, shape, label, group?, color?, image?, icon?, evidence?, data? }`; `x`, `y` are the center, y grows downward. `image`, `icon`, `evidence` join `key` only when a graph uses them (existing keys unchanged).
- Edge: `{ source, target, d, arrow?, label?, lx?, ly?, group? }`. `d` uses only `M`, `L`, `C`, `Z`. `arrow` is `[baseX, baseY, tipX, tipY]`.
- `validateLayout()` rejects anything else. Other tools may produce this plain JSON.

**Packed `.cgl`** (same layout, binary):

- Bytes `CGLB`, container version byte `1`, three zero bytes, little-endian u32 length, JSON header (all non-numeric fields: `key`, `options`, `engine`, ids, labels, groups, section sizes).
- Four LEB128-varint sections: node columns (x, y as deltas, w, h, shape, group); edge columns (source, target, arrow flag, op count); path ops (`M`/`L`/`C`/`Z`, one byte each); path coordinates (zigzag deltas, arrowheads included).
- Coordinates are integers in precision units; the default round trip reproduces the JSON exactly and `isStale` reads the same `key`.
- `decodeLayout` returns a layout whose edges build `d` lazily, plus typed `paths` that `edgeGeometry()` turns into WebGL buffers without strings.
- Only absolute `M`, `L`, `C`, `Z` paths pack (everything `layoutSync` writes).
