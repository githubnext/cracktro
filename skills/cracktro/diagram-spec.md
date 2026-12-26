---
keywords: diagram spec, node sizes, labels, fitting, aspect ratio, semantic icons
---

# Diagram spec

Rules: [diagram-layout.md](diagram-layout.md).

```json
{
  "title": "How a request reaches the database",
  "nodes": [
    { "id": "web", "label": "Web app", "group": "client" },
    { "id": "gw", "label": "API gateway", "icon": "infra.gateway", "shape": "round", "step": 1 },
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
| `icon`, `state`, `iconMode` | [Semantic ID and optional badge/mode](icons.md). Auto placement reserves 1.35 em ahead of text; allow that space in fixed boxes. Point nodes omit marks. |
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

- Estimate 0.6 em/char in Node (roomy for deck sans, close for mono).
- Tight fit → canvas `measureText` once in deck font; pass `w` / `h`.
  Or `layoutDiagram(spec, { measure })` with `measure(text, px) -> { w, h }`.

## Fitting the 16:9 slide

- Set `frame` to SVG body box, not 1920 × 1080 stage.
- Centred uniform shrink only (`maxScale`). Check final `scale` and `fontSize`.
- `minFont` warning → switch direction, shorten labels or split. Keep text ≥ ~18 px.
