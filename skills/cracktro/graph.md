# Graphs (MSAGL layout, Cracktro viewer)

`engine/graph.js` (`window.CracktroGraph`) puts node-and-link graphs on slides — dependency and call graphs, service maps, package trees, knowledge graphs — up to tens of thousands of nodes. Below about 40 nodes a static diagram is usually clearer: [diagram-layout.md](diagram-layout.md).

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

- Use only MSAGL's layout engine. Never load `@msagl/renderer-svg`, `@msagl/renderer-webgl`, the MSAGL viewer or deck.gl; viewer, toolbar, skins and interaction belong to `graph.js`.
- Do not write a custom graph format or viewer; use `.cgl` plus `CracktroGraph`.
- MSAGL is always vendored: ship `engine/msagl.js` beside `graph.js`. Never load MSAGL or any graph library from a CDN or package manager at runtime. The scaffold copies the files into decks whose sources reference `CracktroGraph` or `graph.js` (or `--with graph`).
- Layout never runs on the page. `CracktroGraph.layout()` starts `new Worker(<graph.js URL>, { name: "cracktro-graph" })`, which imports `msagl.js` from beside it — never a Blob or inline source, so `worker-src 'self'` works. No main-thread fallback: hosts that cannot start the worker (e.g. `file://`) need a precomputed layout.
- Precompute every graph whose data is known at build time and keep `graph` beside `precomputed` so staleness is caught ([graph-layout.md](graph-layout.md#precomputed-layouts)). Lay out live only for graphs built or edited while the deck runs (live layout takes from under a second to minutes and can differ between rehearsal and stage).
- Always pass `routing: "bundled"`; layered layout for anything directed ([graph-layout.md](graph-layout.md#choosing-layout-and-routing)).
- Keep groups to 8 or fewer.
- Build extra graph UI with `CracktroDeck.h` / `CracktroDeck.s`, never `innerHTML`.

## Files

| File | Role |
|---|---|
| `engine/graph.js` | `CracktroGraph`: normalize, layout (worker), keys, viewer, skins, slide. Classic script; also `require()`-able in Node. |
| `engine/msagl.js`, `engine/msagl-LICENSE.txt` | Generated `@msagl/core` IIFE (global `msagl`; first line records provenance) and licenses (MIT, plus Apache-2.0 for `reliable-random`). |
| `graph/vendor.mjs` | Reproducible rebuild of `msagl.js` from pins; `--check` verifies it. |
| `graph/layout.mjs` | Offline precompute CLI (`.cgl` / JSON, `--check`, re-encode). |
| `graph/tour.mjs` | Offline tour compiler with `--check`. |
| `graph/diagram.mjs` | Authoring-time static diagrams and bundled routes between fixed bounds. |
| `graph/bench.mjs` | Fetch, decode, viewer build and first frame of layout files in Chrome. |
| `graph/gh-aw-go.mjs`, `graph/gh-aw-go.json`, `engine/assets/graph/gh-aw-go.layout.cgl`, `…/gh-aw-go.tour.json` | Starter `#feature-graph` data, generator, layout and tour. |
| `graph/flow.mjs` | Generator for the starter's small static demo. |
| `graph/*.test.mjs` | Node and browser tests (browser tests skip without Chrome). |
