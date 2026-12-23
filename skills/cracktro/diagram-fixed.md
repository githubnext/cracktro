---
keywords: fixed placement, SVG elements, edge routing, bounds, connectors
---

# Route between existing SVG elements (fixed placement)

Use [MSAGL](diagram-layout.md) to route around fixed artwork.

## Bounds

- Compose first. Use authored top-left `x`, `y`, positive `w`, `h` in shared SVG `viewBox`.
- Rendered SVG → transform four `getBBox()` corners to connector space; take enclosing rectangle.
  Never pass `getBoundingClientRect()` viewport coordinates.
- Box each visible item including unconnected labels. Exclude transparent margins.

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
2. Leave gaps > 2 × `edgePadding`; overlapping padding can close a channel without failing routing. Tune `edgePadding`, `edgeSeparation` or bounds.
3. Rerun `--emit layout`; paste as `const L = …`. Group edges behind art in **same** SVG space:

```js
const connectors = s("g", { "aria-hidden": "true", "pointer-events": "none" },
  ...L.edges.map(e => s("g", { ...(e.step != null ? { "data-step": e.step } : {}) },
    s("path", { d: e.d, fill: "none", stroke: "#8b949e", "stroke-width": 2, "stroke-linecap": "round" }),
    ...(e.head ? [s("path", { d: e.head, fill: "none", stroke: "#8b949e", "stroke-width": 2, "stroke-linejoin": "round" })] : []))));
```

- Describe meaningful connections in the slide's accessible text.
- `length` drives draw-on reveals; `d` drives pulses along the route.
- Check connectors over art every step. Keep spec beside source. Art moved → rerun. Node: `layoutDiagram(spec)`.
