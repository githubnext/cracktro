---
keywords: diagram layout, MSAGL, static diagrams, authoring, diagram.mjs
---

# Static diagram layout (MSAGL at authoring time)

Run `graph/diagram.mjs` offline. Bake slide-pixel geometry into `CracktroDeck.s(...)` SVG.

## When to use it

| Slide | Use |
|---|---|
| Technical relationships, event order or elapsed time | [Semantic diagram builders](technical-diagrams.md) first, including small diagrams. |
| Decorative boxes or a simple fork outside these families | Hand-placed markup ([arrows.md](arrows.md)). |
| Existing SVG cards, illustrations or panels that must not move | Fixed placement: [diagram-fixed.md](diagram-fixed.md). |
| ~5–40 static connected boxes, no exploration | Automatic placement. |
| > ~40 nodes, or panned/zoomed/searched/toured | Live viewer ([graph.md](graph.md)). |
| Built or edited while the deck runs | Live viewer with worker layout ([graph.md](graph.md)). |

Above ~40 nodes, split or use a viewer before shrinking labels.

## Load only what you need

| Task | Load |
|---|---|
| Write the spec: node/edge fields, options, label sizing, fitting the 16:9 frame | [diagram-spec.md](diagram-spec.md) |
| Route connectors between existing SVG artwork (`placement: "fixed"`) | [diagram-fixed.md](diagram-fixed.md) |
| Output JSON, edge-route fields, bundled-routing diagnostics, `--emit js` / `--emit layout`, CSS and reveals on the slide | [diagram-output.md](diagram-output.md) |
| Clusters (same hierarchy as the viewer) | [graph-input.md](graph-input.md#clusters) |
| MSAGL engine behavior and gotchas | [msagl/SKILL.md](msagl/SKILL.md) |

## Workflow

1. Save JSON spec in consuming repo, outside shipped deck.
2. Preview: `node <skill-dir>/graph/diagram.mjs spec.json --emit svg --out /tmp/<id>.svg`. Read all `cracktro:` stderr diagnostics. Fix crossings, crowding, direction.
3. Bake:
   - Custom cards/connectors/motion → `--emit layout` as `const L = ...`.
   - Plain boxes → `--emit js --prefix ct-<slide>-dia`. Paste `s(...)` SVG into `build()`; style with CSS.
4. Check: `node <skill-dir>/verify/arrows.mjs <deck>`, then review every step ([diagnose.md](diagnose.md)).

Edit spec named on first line; rebake. Never edit generated coordinates.

## Rules

- Lay out only with `graph/diagram.mjs` or `graph/layout.mjs` (both use vendored `engine/msagl.js`). No other graph library, no second MSAGL copy, no `@msagl/core` install.
- Ship static markup only; never load `graph.js` or `msagl.js` for a baked diagram.
- No ellipses: use `box` or `round`; `circle` only for small markers.
- Always pass `routing: "bundled"`, prefer `layered`; fallbacks per [graph-layout.md](graph-layout.md#choosing-layout-and-routing). Never bake `straight` when a bundled route works.
- Build with `CracktroDeck.h` / `CracktroDeck.s`, never `innerHTML`.
- Re-run the tool whenever the spec changes, then `verify/arrows.mjs`.

## Files

| File | Role |
|---|---|
| `graph/diagram.mjs` | CLI and module (`layoutDiagram`, `edgeRoute`, `pathSegments`, `pathLength`, `pointAlong`, `toLayout`, `toJs`, `toSvg`): spec → `cracktro-diagram` JSON, layout-only `L`, `s(...)` snippet or preview SVG. |
| `graph/layout.mjs` | Loads vendored MSAGL in a Node `vm` context (`msagl()`); reused by `diagram.mjs`. |
| `engine/graph.js` | `layoutSync()`, the MSAGL layout `diagram.mjs` wraps. |
| `graph/diagram.test.mjs` | Determinism, fitting, arrowheads, routing, bundling, emitters, CLI. |
| `graph/feature-diagram.json`, `starter/deck/feature-diagram.js` | Layout-only worked example and its spec. |
| `graph/feature-orbital-loom.json`, `starter/deck/feature-orbital-loom.js` | [Animation graph](animation-graph.md) with synchronized pulses along baked MSAGL routes. |
