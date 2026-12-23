---
keywords: graphs, MSAGL, network visualization, graph.js, viewer, layout
---

# Graphs (MSAGL layout, Cracktro viewer)

Use `engine/graph.js` (`window.CracktroGraph`) for interactive networks up to tens of thousands of nodes. Below ~40 nodes prefer a [static diagram](diagram-layout.md).

| Layer | Role |
|---|---|
| Layout | [MSAGL](https://github.com/microsoft/msagljs) `@msagl/core`, vendored as `engine/msagl.js`; runs only in a dedicated Web Worker or offline in Node (`graph/layout.mjs`). |
| Viewer | Reskinnable Cracktro viewer; WebGL by default, SVG fallback; DOM built with `CracktroDeck.h` / `CracktroDeck.s` and `--ui-*` tokens. |
| Precompute | `graph/layout.mjs` writes `.cgl` (packed) or JSON ahead of time; the slide draws it on entry and re-lays out only when stale. **Recommended for every graph.** |
| Slide | `CracktroGraph.slide()`: story steps or a tour that focus, caption and zoom. |

## Load only what you need

| Task | Load |
|---|---|
| Put a graph on a slide; slide options; lazy loading contract (Loading) | [graph-slide.md](graph-slide.md) |
| Graph input (nodes, avatars, mascots, Octicons, evidence), [clusters](graph-input.md#clusters), `.cgl` / layout format | [graph-input.md](graph-input.md) |
| Choose layout and routing; layout options; massive graphs; precompute, staleness, size budget; upgrading MSAGL | [graph-layout.md](graph-layout.md) |
| Tours: stops, compilation, camera speed limits | [graph-tours.md](graph-tours.md) |
| Viewer API, renderer, toolbar, keys, full screen, search, `screen` / `inset` / `bleed`, images, skins, tests | [graph-viewer.md](graph-viewer.md) |
| Maintain the starter `#feature-graph` (gh-aw) and `#feature-graph-flow` (small static demo) slides | [graph-demos.md](graph-demos.md) |
| Static diagrams or routes between fixed SVG boxes | [diagram-layout.md](diagram-layout.md) |
| MSAGL engine behavior and API | [msagl/SKILL.md](msagl/SKILL.md) |

## Rules

- MSAGL layout only. Never load `@msagl/renderer-svg`, `@msagl/renderer-webgl`, MSAGL viewer or deck.gl.
- Use `.cgl` plus `CracktroGraph` for viewer, toolbar, skins and interaction. No custom formats/viewers.
- Ship vendored `engine/msagl.js` beside `graph.js`; never load graph libraries from CDNs or package managers at runtime. Scaffold detects `CracktroGraph` or `graph.js`, or use `--with graph`.
- `CracktroGraph.layout()` starts `new Worker(<graph.js URL>, { name: "cracktro-graph" })` to import adjacent `msagl.js` (`worker-src 'self'`). No Blob, inline source or main-thread fallback. Precompute where workers can't start (e.g. `file://`).
- [Precompute](graph-layout.md#precomputed-layouts) all build-time graphs; keep `graph` beside `precomputed` for staleness checks. Reserve live layout for runtime creation or edits: timing and results can vary.
- Always pass `routing: "bundled"`. Directed → [layered](graph-layout.md#choosing-layout-and-routing).
- Keep groups to 8 or fewer.
- Build extra graph UI with `CracktroDeck.h` / `CracktroDeck.s`, never `innerHTML`.

## Files

| File | Role |
|---|---|
| `engine/graph.js` | `CracktroGraph`: normalize, layout (worker), keys, viewer, skins, slide. Classic script; also `require()`-able in Node. |
| `engine/msagl.js`, `engine/msagl-LICENSE.txt` | Generated `@msagl/core` IIFE (global `msagl`; first line records provenance) and MIT licenses. |
| `graph/vendor.mjs` | Reproducible rebuild of `msagl.js` from pins; `--check` verifies it. |
| `graph/layout.mjs` | Offline precompute CLI (`.cgl` / JSON, `--check`, re-encode). |
| `graph/tour.mjs` | Offline tour compiler with `--check`. |
| `graph/diagram.mjs` | Authoring-time static diagrams and bundled routes between fixed bounds. |
| `graph/bench.mjs` | Fetch, decode, viewer build and first frame of layout files in Chrome. |
| `graph/gh-aw-go.mjs`, `graph/gh-aw-go.json`, `engine/assets/graph/gh-aw-go.layout.cgl`, `…/gh-aw-go.tour.json` | Starter `#feature-graph` data, generator, layout and tour. |
| `graph/flow.mjs` | Generator for the starter's small static demo. |
| `graph/*.test.mjs` | Node and browser tests (browser tests skip without Chrome). |
