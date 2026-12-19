# Diagram spec

Part of [diagram-layout.md](diagram-layout.md). Rules live there.

```json
{
  "title": "How a request reaches the database",
  "nodes": [
    { "id": "web", "label": "Web app", "group": "client" },
    { "id": "gw", "label": "API gateway", "shape": "round", "step": 1 },
    { "id": "auth", "label": "Auth\nservice", "step": 2, "class": "hot" },
    { "id": "db", "label": "Postgres", "group": "data", "step": 3 }
  ],
  "edges": [
    ["web", "gw"],
    { "source": "gw", "target": "auth", "label": "verify", "step": 2 },
    { "source": "auth", "target": "db", "step": 3, "class": "hot" }
  ],
  "options": { "direction": "LR", "fontSize": 28, "routing": "bundled" },
  "frame": { "w": 1600, "h": 600 }
}
```

| Field | Meaning |
|---|---|
| `title` | Accessible name of the SVG (`role="img"`). Required; missing → diagnostic. |
| `nodes[]` | Bare id or `{ id, label, shape, group, w, h, step, lit, class, parent }`. `label` defaults to id; `\n` breaks lines. Nodes named only by edges are added. `parent` places the node in a cluster. |
| `clusters[]` | `{ id, label, parent? }` ([graph-input.md](graph-input.md#clusters)). Output frames are in the same scaled slide coordinates; SVG and `--emit js` draw them, `--emit layout` returns `clusters`. Not accepted with fixed placement. |
| `shape` | `box` (default), `round` (pill corners), `circle`, `diamond`, `point`. `ellipse` is drawn as `round` and reported. |
| `w`, `h` | Exact node size in slide px at scale 1, for labels that must fit exactly or non-text content. |
| `edges[]` | `[source, target, label?]` or `{ source, target, label, step, lit, class, directed }`. Input order kept. |
| `directed` | Default `true`: arrowheads and layered layout. |
| `step`, `class` | Passed through as `data-step` and a class on the node/edge group. |
| `lit` | Step number or array → `data-lit` (space separated); `reveal` marks `.cr-reveal-lit` at those steps (highlight stops after the build). |
| `options.direction` | `TB` (default), `LR`, `BT`, `RL`. LR for pipelines/request paths on 16:9; TB for trees. |
| `options.algorithm` | `auto` (`layered` directed, `force` undirected), `layered`, `force`, `mds`. |
| `options.routing` | `auto` (`sugiyama` layered, `bundled` force), `sugiyama` (layered only), `spline`, `straight`, `rectilinear`, `bundled`. Always pass `bundled`. |
| `options.fontSize` | Label px at scale 1 (default 24; edge labels 0.85×). Match the slide's body text. |
| `options.charWidth`, `lineHeight` | Label estimate: em per char (0.6), em per line (1.2). |
| `options.padding`, `minWidth`, `minHeight` | Space around labels (16) and minimum node size. |
| `options.nodeSep`, `layerSep` | In-layer and between-layer gaps; default 1× and 2.5× `fontSize`. |
| `options.edgePadding`, `edgeSeparation` | Route-to-node clearance (MSAGL default 2) and strand spacing inside a bundle (0.5). Raise both for `bundled` ([diagram-output.md](diagram-output.md#bundled-routing)). |
| `options.arrowLength` | Arrowhead length at scale 1 (0.6 × `fontSize`); MSAGL leaves this gap before the target. |
| `frame` | `{ w, h, pad, maxScale, minFont, align }`. Default 1600 × 720, `pad` 8, `maxScale` 1, `minFont` 18, `align` `center` (or `start`). |

## Label sizes

- Node has no fonts or canvas, so labels use an estimate; 0.6 em/char is roomy for the deck's sans and about right for its mono.
- To hug a label, measure once in the browser (canvas `measureText` in the deck font) and pass `w` / `h`, or call `layoutDiagram(spec, { measure })` with `measure(text, px) -> { w, h }`.

## Fitting the 16:9 slide

- Set `frame` to the box the SVG fills inside the slide body, not the 1920 × 1080 stage.
- The result is centred and scaled down uniformly to fit, never enlarged (`maxScale`). Output `scale` and `fontSize` give the final label size.
- Below `minFont` the tool reports it: switch direction, shorten labels, or split — text under ~18 px is unreadable from the back of the room.
