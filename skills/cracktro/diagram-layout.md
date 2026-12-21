# Static diagram layout (MSAGL at authoring time)

`graph/diagram.mjs` runs the vendored MSAGL (`engine/msagl.js`) while you **write** a slide: JSON boxes, clusters and arrows in → node rectangles, cluster frames, routed edges, arrowheads and label positions in slide pixels out. Bake the result into the slide as `CracktroDeck.s(...)` SVG; the shipped slide loads no `graph.js`, worker or MSAGL. Use it instead of hand-guessing coordinates whenever a slide has more than a few connected boxes.

## When to use it

| Slide | Use |
|---|---|
| 2–5 boxes in a row or a simple fork | Hand-placed markup ([arrows.md](arrows.md)). |
| Existing SVG cards, illustrations or panels that must not move | Fixed placement: [diagram-fixed.md](diagram-fixed.md). |
| ~5–40 connected boxes known at build time, shown not explored (architecture maps, request paths, pipelines, flowcharts, dependency/ownership trees, state machines) | Automatic placement (this file). |
| > ~40 nodes, or panned/zoomed/searched/toured | Live viewer ([graph.md](graph.md)). |
| Built or edited while the deck runs | Live viewer with worker layout ([graph.md](graph.md)). |

A diagram needing > ~40 nodes to fit is usually two slides or a viewer: split before shrinking labels.

## Load only what you need

| Task | Load |
|---|---|
| Write the spec: node/edge fields, options, label sizing, fitting the 16:9 frame | [diagram-spec.md](diagram-spec.md) |
| Route connectors between existing SVG artwork (`placement: "fixed"`) | [diagram-fixed.md](diagram-fixed.md) |
| Output JSON, edge-route fields, bundled-routing diagnostics, `--emit js` / `--emit layout`, CSS and reveals on the slide | [diagram-output.md](diagram-output.md) |
| Clusters (same hierarchy as the viewer) | [graph-input.md](graph-input.md#clusters) |
| MSAGL engine behavior and gotchas | [msagl/SKILL.md](msagl/SKILL.md) |

## Workflow

1. Write the spec as JSON in the consuming repository (e.g. beside slides metadata), outside the shipped deck folder.
2. Preview: `node <skill-dir>/graph/diagram.mjs spec.json --emit svg --out /tmp/<id>.svg`. Fix crossings, crowding and direction in the spec. Read every `cracktro:` diagnostic on stderr.
3. Bake with one emitter:
   - `--emit layout`: positions and routes as `const L = ...`; the slide draws its own cards, connectors and motion. For rich, designed slides.
   - `--emit js --prefix ct-<slide>-dia`: a ready `s(...)` SVG tree; paste into `build()` and add CSS. For plain box diagrams.
4. Check: `node <skill-dir>/verify/arrows.mjs <deck>`, then review every step ([diagnose.md](diagnose.md)).

Never hand-edit generated coordinates; edit the spec and re-bake (the snippet's first line names its spec).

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
