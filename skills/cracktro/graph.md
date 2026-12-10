# Graphs (MSAGL layout, Cracktro viewer)

`engine/graph.js` (`window.CracktroGraph`) puts node-and-link graphs on slides: dependency graphs, call graphs,
service maps, package trees, knowledge graphs. It is built for **massive graphs**, meaning thousands to tens of
thousands of nodes. Small diagrams still work, but a hand-placed SVG is often clearer below about 15 nodes.

The pieces:

| Layer | What it does |
|---|---|
| Layout | [MSAGL](https://github.com/microsoft/msagljs)'s layout engine (`@msagl/core`), vendored as `engine/msagl.js`. It runs only in a dedicated Web Worker, or offline in Node through `graph/layout.mjs`. |
| Viewer | A Cracktro viewer that can be reskinned. It draws with SVG for small graphs and WebGL for large ones. All DOM is built with the Cracktro UI framework (`CracktroDeck.h` / `CracktroDeck.s`, `--ui-*` tokens). |
| Precompute | `graph/layout.mjs` writes a layout JSON ahead of time. The slide uses it while it is fresh and lays out again in the worker when it is stale. |
| Slide | `CracktroGraph.slide()`: a deck slide with story steps that focus nodes, show a caption and zoom. |

## Rules

- **Only MSAGL's layout engine is used.** Do not load `@msagl/renderer-svg`, `@msagl/renderer-webgl`, the MSAGL
  viewer or deck.gl. The viewer, toolbar, skins and interaction all belong to `graph.js`.
- **MSAGL is always vendored.** Ship `engine/msagl.js` beside `graph.js`. Never load MSAGL, or any other graph
  library, from a CDN or a package manager at runtime. The scaffold copies the vendored files into the deck.
- **Layout never runs on the page.** `CracktroGraph.layout()` starts a dedicated worker (`new Worker(…, { name:
  "cracktro-graph" })`) that imports `msagl.js` and `graph.js`. There is no main-thread fallback. For a host that
  cannot start that worker, such as a deck opened from `file://`, precompute the layout.
- Build any extra graph UI with `CracktroDeck.h` / `CracktroDeck.s`, never `innerHTML`.

## Files

| File | Role |
|---|---|
| `engine/graph.js` | `CracktroGraph`: normalize, layout (worker), precompute keys, viewer, skins, slide. Classic script; it also loads in Node with `require()`. |
| `engine/msagl.js` | Vendored `@msagl/core` IIFE bundle (global `msagl`), generated. The first line records its provenance. |
| `engine/msagl-LICENSE.txt` | Licenses for every bundled package (MIT, plus Apache-2.0 for `reliable-random`). |
| `graph/vendor.mjs` | Rebuilds `msagl.js` reproducibly from pinned versions; `--check` verifies the committed file. |
| `graph/layout.mjs` | Offline precompute CLI with `--check` for CI. |
| `graph/tour.mjs` | Offline tour precompile CLI with `--check` for CI (see Tours). |
| `graph/synthetic.mjs` | Generator for the starter deck's demo data, a SYNTHETIC package ecosystem (see Starter demo). |
| `engine/assets/graph/synthetic-deps.layout.json` | That demo's precomputed layout, written by `graph/synthetic.mjs`. |
| `graph/graph.test.mjs`, `graph/viewer.browser.test.mjs` | Node and browser tests. The browser test skips when Chrome is missing. |

## Putting a graph on a slide

Load `graph.js` after `runtime.js`. `msagl.js` is loaded by the worker, not by the page, so it needs no
`<script>` tag; it must sit beside `graph.js`.

```js
const G = window.CracktroGraph;
CracktroDeck.slide(G.slide({
  id: "deps", title: "Who depends on the API",
  graph: {                                     // or: precomputed: "assets/graphs/deps.layout.json", src: "deps.json"
    nodes: [{ id: "api", group: "svc" }, { id: "db", shape: "ellipse", group: "data" }, "cache"],
    edges: [["api", "db", "reads"], ["api", "cache"], ["cache", "db"]],
  },
  options: { direction: "LR" },                // layout options, see below
  skin: "blueprint",                           // or an object, see Skins
  story: [
    { caption: "The whole system" },
    { focus: "api", neighbors: true, caption: "The API and what it touches" },
    { focus: ["cache", "db"], zoom: 3, caption: "The hot path" },
    { focus: [{ group: "data" }, "api"], caption: "Every data store, and the API" },
  ],
  notes: "…",
}));
```

The slide lays out, or loads, its graph on first entry, shows a status line while it works, and cancels the worker if
you leave first. Story steps take part in deck navigation: Next advances the step before the slide changes, and
`steps()` reports progress. Slide options: `id` (required), `title`, `graph` / `layout` / `precomputed` / `src`,
`options`, `skin`, `renderer`, `threshold`, `labels`, `story`, `notes`, `reading`, `group`, `header`, `className`,
`embed` (a bare `div` to place inside another slide), `tour`. A step's `focus` takes node ids and `{ group }` entries,
which light every node in that group. To navigate the graph, with routed fly-throughs along paths, use a `tour`
instead of a `story` (see Tours).

## Tours

A tour is an ordered list of stops that the slide steps through with → / ←. Each stop is framed, highlighted and
captioned. Path stops fly the camera along the routed edge curves from one node to the next.

```js
CracktroDeck.slide(G.slide({
  id: "deps", precomputed: "assets/graphs/deps.layout.json",
  tour: [                                       // or { stops: [...], directed: true }, a compiled tour, or a URL
    { caption: "The whole system" },            // no target: overview (fit)
    { rank: 3, caption: "The three hubs" },     // top-k by MSAGL pageRank
    { node: "api", neighbors: true, caption: "The API and what it touches" },
    { group: "data", caption: "Every data store" },
    { path: ["web", "api", "db"], caption: "A request, end to end" },
  ],
}));
```

Stop fields: `node`, `nodes` (ids), `group`, `rank` (top-k nodes), `neighbors` (add direct neighbors), `path`
(two or more waypoints, joined by the shortest drawn route between each pair), `caption`, `zoom`, `padding`, and
`overview: true`. Targets combine; a stop with `group` and `path` frames the whole group while it flies the path.
`directed: true` on the tour makes paths follow edge direction. Unknown ids or groups and unreachable waypoints
throw with the stop number.

**Compilation uses MSAGL's native geometry, never on the page.** `CracktroGraph.tour(layout, spec, { signal })`
compiles the spec in a dedicated worker (the same one-shot worker as layout, terminated on answer or abort). There,
each routed edge's SVG path is rebuilt as an MSAGL `Curve` of `LineSegment` and `BezierSeg` parts. Shortest paths use
Dijkstra weighted by each curve's native arc `length`, curves walked against their direction use `reverse()`, and the
joined route is sampled at equal arc length with `getParameterAtLength` and `value`. `rank` uses MSAGL's `pageRank`,
which spreads rank over edges in both directions, so it ranks well-connected hubs rather than sinks. Frames are bounding
boxes of the stop's nodes. When workers are unavailable, `tourSync(null, layout, spec)` computes the same geometry
in plain JS, with polyline arc lengths and degree ranking, and `engine` records which one was used.

A compiled tour is JSON: `{ format: "cracktro-graph-tour", version, key, layout, spec, engine, stops }`. Each stop has
`kind` (`overview`, `nodes` or `path`), `nodes`, `frame`, an optional `caption`, `zoom` and `padding`, and, for paths,
`path`, `edges`, `route` (sampled `[x, y]` points), `length` and `marks` (each path node's arc fraction, so nodes
light up as the camera passes them). Its `key` hashes the layout key, the normalized spec and the MSAGL version.
A slide reuses a fresh compiled tour and recompiles a stale one from its embedded `spec`. Precompile it like a layout:

```sh
node <skill-dir>/graph/tour.mjs deps.layout.json deps.tour-spec.json --out deps.tour.json
node <skill-dir>/graph/tour.mjs deps.layout.json deps.tour-spec.json --out deps.tour.json --check   # exits 1 when stale
```

`view.play(stop, { position, animate, zoom, padding })` plays one compiled stop on any viewer. The fly-through first
zooms toward the route start, then follows the route at a constant speed, then settles on the frame. With
`prefers-reduced-motion`, or `animate: false`, it jumps straight to the frame. Every stop sets the caption and
announces "Stop n of N. caption" in the viewer's `aria-live` region. `slide.tour` returns the compiled tour once it
is loaded.

## Starter demo

The starter deck's `#feature-graph` slide (`starter/deck/feature-graph.js`) shows the workflow end to end. It uses a
SYNTHETIC package ecosystem of 2,400 nodes and 3,852 edges in eight teams. Every package and team is invented, so
never present the numbers as measurements. Its layout is precomputed with MDS and bundled routing (`simplify: 2`), so
dependencies merge into trunks instead of a hairball. The slide loads `graph.js` lazily on first entry, embeds
`CracktroGraph.slide({ embed: true, precomputed })`, and steps from the overview to the most depended-on package
and then to an island joined by two bridges. Its three steps are a `tour`; the last stop flies over both bridges.

```sh
node <skill-dir>/graph/synthetic.mjs           # regenerate the data and its precomputed layout
node <skill-dir>/graph/synthetic.mjs --check   # exits 1 when the committed layout is missing or stale
```

`facts()` recomputes the numbers the captions quote, and `graph/graph.test.mjs` checks that the slide, its
`slides.md` entry and the committed layout all agree with the generator. Change the seed, sizes or bridges only
together with the story and captions. The voice track then needs rebuilding as well (voice.md).

## Input

`{ nodes?, edges, directed? }` or a bare edge list `[[source, target, label?], …]`.

- Node: an id string, or `{ id, label?, group?, color?, shape?, w?, h?, data? }`. Shapes: `box` (default), `round`,
  `ellipse`, `circle`, `diamond`, `point`. `group` picks a palette color and `color` overrides it.
- Edge: `[source, target, label?]` or `{ source, target, label?, group?, directed? }`. Edges to unknown ids create
  those nodes unless `strict: true`.
- `normalize()` never throws on bad input. It drops or merges entries and lists what it changed in `diagnostics`.

## Layout options and massive graphs

| Option | Values | Default (`auto`) |
|---|---|---|
| `algorithm` | `layered` (Sugiyama), `mds`, `force` | `layered` when directed, `force` when undirected; `mds` above 2,000 nodes or 4,000 edges |
| `routing` | `spline`, `bundled`, `straight`, `rectilinear`, `none` | Layered: `spline`, `straight` above 2,000 edges. Force and MDS: `bundled` up to 800 nodes + edges, `spline` up to 1,500, then `straight` |
| `direction` | `TB`, `LR`, `BT`, `RL` | `TB` (layered only) |
| `nodeSep`, `layerSep` | numbers | MSAGL defaults |
| `shape`, `fontSize`, `padding`, `minWidth`, `minHeight` | node sizing | `box`, 14, 10, 24, 20 |
| `simplify` | number (layout units) | `0.5`: routed polylines drop points closer than this to the drawn line; `0` keeps every point |
| `signal` | `AbortSignal` | Cancels the worker. |

The defaults follow MSAGL's own scaling advice. Layered layout and spline routing are the right choice for
hierarchies up to a couple of thousand nodes. Beyond that, MDS with straight edges keeps layout times to seconds.
Force and MDS layouts scatter edges across each other, so `auto` bundles them while the graph is small enough:
`bundled` merges edges that travel together into shared trunks, at about three times the spline cost (2 s for 800
nodes + edges, 30 s for 1,000 nodes and 1,600 edges). For massive graphs:

1. **Precompute** (next section) so the audience never waits for layout. Precomputing also makes `routing:
   "bundled"` affordable on thousands of nodes: the starter demo bundles 3,852 edges offline in about a minute.
   Pass `simplify: 2` (or `--simplify 2`) to keep the bundled file small; dense bundles otherwise carry thousands of
   points per edge.
2. Live, use `routing: "straight"` and short or no labels. The WebGL viewer culls labels to what fits on screen anyway.
3. Tell the story with `focus` steps. The overview shows shape, and each step zooms in on a neighborhood.
4. Group nodes (`group`) rather than coloring them one by one, and keep groups to 8 or fewer so the palette stays
   distinguishable.

## Precomputed layouts

```sh
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.json --direction LR
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.json --check   # CI
```

Every layout records `key`, a content hash of the format version, the MSAGL version, the graph and the layout
options, together with the `options` it was made with. Use it on a slide in one of two ways:

- `precomputed: "…layout.json"` alone: the layout is used as it is.
- `precomputed` **and** `graph`: the layout is used while `isStale(layout, graph)` is false. When the graph or
  options have changed, the slide warns (`onStale`), shows "precomputed layout is stale" and lays out again in the
  worker, keeping the precomputed options.

`--check` recomputes only the key and exits 1 when the file is missing or stale. It reuses the stored options unless
you pass different ones. Run it in CI next to the deck's other checks. The key is computed before label sizing, so a
layout made in Node matches the browser even though the browser measures text with a canvas. Precompute when the
graph has more than a few thousand elements, when the deck must work from `file://`, or when the layout must not
change between rehearsal and stage.

API equivalents: `graphKey(graph, opts)`, `isStale(layout, graph, opts?)`, `resolve({ graph, layout, precomputed,
src }, opts)` and `load(url, opts)` (a layout JSON is used as is; anything else is laid out in the worker).

## Layout format

`{ format: "cracktro-graph-layout", version: 1, key, options, engine: { name, version, algorithm, routing, ms },
directed, bbox: { x, y, w, h }, nodes, edges, diagnostics }`

- Node: `{ id, x, y, w, h, shape, label, group?, color?, data? }`, where `x` and `y` are the center and y grows
  downward.
- Edge: `{ source, target, d, arrow?, label?, lx?, ly?, group? }`. `d` is an SVG path using only `M`, `L`, `C` and
  `Z`. `arrow` is `[baseX, baseY, tipX, tipY]`.

`validateLayout()` rejects anything else. A layout is plain JSON, so other tools can produce one.

## Viewer

`CracktroGraph.view(el, layout, opts)` mounts a viewer and returns
`{ el, renderer, layout, fit(), zoom(f), select(id), focus(ids, { neighbors, zoom, padding, animate, fit }),
caption(text), play(stop, opts), camera(), describe(), resize(), fullscreen(on?), isFullscreen(), destroy() }`. `focus` takes node ids and `{ group }` entries.

- **Renderer.** `renderer: "auto" | "svg" | "webgl"`. Auto switches to WebGL above `threshold` (default 1,500
  nodes + edges) and falls back to SVG when WebGL is unavailable. SVG is crisp and inspectable. WebGL draws signed
  distance field (SDF) node shapes, line edges and arrowheads in a few draw calls, plus a culled 2D label overlay
  (`maxLabels`, default 400; `minLabelPx`, default 9; `labels: "auto" | "always" | "never"`).
- **Toolbar** (`controls: false` hides it): zoom −/+, Fit, full screen ⛶, a node search (Enter cycles through matches by label or id,
  Escape clears) and a node-count and renderer label. It is styled only with the deck's `--ui-line`, `--ui-bg`,
  `--ui-fg`, `--ui-hi` and `--ui-accent` tokens, so it matches the rest of the deck chrome. Fitted views start below
  the toolbar.
- **Interaction:** drag to pan, wheel to zoom, double-click to fit, and click a node to select it and its neighbors.
  Keys on the focused viewer: `+` / `-` zoom, `0` fit, arrow keys pan, `[` / `]` cycle through the selected node's neighbors (or all nodes), `f` full screen, Escape clears.
- **Full screen** (`fullscreen: false` removes the button and the `f` key): the viewer fills the whole screen at the
  same framing and story step, then returns to its slide on Escape, `f`, the ⛶ button or `fullscreen(false)`.
  Deck slides are scaled with a transform, which traps `position: fixed`, so the viewer moves into a
  `.cg-fs` overlay (`role="dialog"`, `aria-modal`) on `<body>` that copies the slide's colors, fonts and an opaque
  background. It also asks for native browser full screen and falls back to filling the window when that is refused.
  Keys stay inside the overlay, so the deck cannot change slides underneath it, and leaving the slide or `destroy()`
  exits first.
  The host is `role="application"`, and selections are announced in an `aria-live` region. `describe()` gives a
  text summary for the reading view.
- `onSelect(node | null)` reports selections.

## Skins

`skin` is a preset name, `deck` (the default, which follows the slide's colors), `blueprint`, `neon`, `paper` or
`mono`, or an object that extends one:

```js
skin: { base: "paper", accent: "#c2410c", palette: ["#1d4ed8", "#b91c1c", "#15803d"] }
```

Keys: `bg`, `fg`, `node`, `stroke`, `edge`, `edgeOpacity`, `accent`, `font`, `palette`. They become CSS custom
properties on the `.cg` host (`--cg-bg`, `--cg-fg`, `--cg-node`, `--cg-stroke`, `--cg-edge`, `--cg-edge-opacity`,
`--cg-accent`, `--cg-font`, `--cg-p0`…), so deck CSS can restyle a viewer without touching JavaScript. Both
renderers read the same variables. The default palette is Okabe-Ito, which stays distinguishable under the common
color-vision deficiencies.

## Upgrading MSAGL

1. Change `MSAGL_VERSION` (and, when needed, `ESBUILD_VERSION` or the `PINNED` transitive versions) in
   `graph/vendor.mjs`, and change `MSAGL_VERSION` in `engine/graph.js` to match.
2. `node graph/vendor.mjs` rebuilds `engine/msagl.js` and `engine/msagl-LICENSE.txt` in a temporary directory.
   It never touches the repository's dependencies.
3. `node graph/vendor.mjs --check` confirms the rebuild is byte-identical.
4. `node --test graph/` checks the pins, licenses, layout and viewer. Re-run `graph/layout.mjs --check` for any
   precomputed layouts: a new MSAGL version changes every key, so they must be regenerated.

## Tests

```sh
node --test skills/cracktro/graph/
```

The browser test runs in headless Chrome with SwiftShader WebGL and skips without Chrome. It checks that the page
never loads `msagl.js` (layout is worker-only), the SVG and WebGL views, search, focus, a 3,000-node MDS layout,
cancellation, stale-layout fallback, slide story steps, and tours compiled in the worker and played along their route.
