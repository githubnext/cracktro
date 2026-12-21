# Route between existing SVG elements (fixed placement)

Part of [diagram-layout.md](diagram-layout.md). MSAGL routes around authored bounds without moving the artwork.

## Bounds

- Compose the slide first. In the shared SVG `viewBox`, record each item's top-left `x`, `y` and positive `w`, `h`; prefer authored coordinates.
- Measuring a rendered SVG: take `getBBox()`, map all four corners through the element's transform into the connector SVG's coordinates, take the enclosing rectangle. Never pass `getBoundingClientRect()` viewport coordinates.
- Include occupied areas (e.g. labels) as nodes even without edges. One box per item, covering visible art, not transparent margins.

```json
{
  "title": "Three inputs share a route around the central panel",
  "placement": "fixed",
  "frame": { "w": 800, "h": 440 },
  "nodes": [
    { "id": "a", "x": 30, "y": 60, "w": 100, "h": 48 },
    { "id": "b", "x": 30, "y": 185, "w": 100, "h": 48 },
    { "id": "c", "x": 30, "y": 310, "w": 100, "h": 48 },
    { "id": "panel", "x": 260, "y": 100, "w": 250, "h": 240 },
    { "id": "out", "x": 660, "y": 185, "w": 110, "h": 48 }
  ],
  "edges": [["a", "out"], ["b", "out"], ["c", "out"]],
  "options": { "routing": "bundled", "edgePadding": 8, "edgeSeparation": 4 }
}
```

## Behavior

- Defaults to `bundled` with `edgeSeparation: 2`; also accepts `spline`, `rectilinear`, `straight`. Keep `bundled` (or `rectilinear` for orthogonal artwork).
- Never fits the drawing: `frame.w/h` only set the preview `viewBox`. Direction, algorithm, fitting options, node shapes and clusters do not apply.
- Unknown endpoints, invalid bounds and missing routes are errors; no fallback center lines are baked.
- `straight` does not avoid obstacles; use only for comparison and check crossing/clipping diagnostics.

## Workflow

1. `node <skill-dir>/graph/diagram.mjs routes.json --emit svg --out /tmp/routes.svg` (shows proxy rectangles, not artwork). Read stderr; inspect where strands converge and split.
2. Leave more than 2 × `edgePadding` where you want a channel between boxes. Overlapping padding can close that channel without preventing routing. Tune `edgePadding`, `edgeSeparation` or bounds if needed.
3. Rerun with `--emit layout`, paste as `const L = …`, render only its edges in a group behind the artwork in the **same** SVG coordinate space:

```js
const connectors = s("g", { "aria-hidden": "true", "pointer-events": "none" },
  ...L.edges.map(e => s("g", { ...(e.step != null ? { "data-step": e.step } : {}) },
    s("path", { d: e.d, fill: "none", stroke: "#8b949e", "stroke-width": 2, "stroke-linecap": "round" }),
    ...(e.head ? [s("path", { d: e.head, fill: "none", stroke: "#8b949e", "stroke-width": 2, "stroke-linejoin": "round" })] : []))));
```

- Describe meaningful connections in the slide's accessible text.
- `length` drives draw-on reveals; `d` drives pulses along the route.
- Review connectors over the real artwork at every reveal step. Keep the spec beside the slide source; rerun when artwork moves. Node callers: `layoutDiagram(spec)`.
