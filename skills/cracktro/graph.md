# Graphs (MSAGL layout, Cracktro viewer)

`engine/graph.js` (`window.CracktroGraph`) puts node-and-link graphs on slides: dependency graphs, call graphs,
service maps, package trees, knowledge graphs. It is built for **massive graphs**, meaning thousands to tens of
thousands of nodes. Small diagrams still work, but below about 40 nodes a static diagram is often clearer: lay it out at authoring
time with `graph/diagram.mjs` (`diagram-layout.md`).

The pieces:

| Layer | What it does |
|---|---|
| Layout | [MSAGL](https://github.com/microsoft/msagljs)'s layout engine (`@msagl/core`), vendored as `engine/msagl.js`. It runs only in a dedicated Web Worker, or offline in Node through `graph/layout.mjs`. |
| Viewer | A Cracktro viewer that can be reskinned. It draws with WebGL from the first graph step and falls back to SVG when unavailable. All DOM is built with the Cracktro UI framework (`CracktroDeck.h` / `CracktroDeck.s`, `--ui-*` tokens). |
| Precompute | `graph/layout.mjs` writes the layout ahead of time, as a packed `.cgl` file or JSON. The slide draws it on first entry with no layout wait, and lays out again in the worker only when it is stale. **This is the recommended way to ship any graph.** |
| Slide | `CracktroGraph.slide()`: a deck slide with story steps that focus nodes, announce a caption and zoom. |

## Rules

- **Only MSAGL's layout engine is used.** Do not load `@msagl/renderer-svg`, `@msagl/renderer-webgl`, the MSAGL
  viewer or deck.gl. The viewer, toolbar, skins and interaction all belong to `graph.js`.
- **Do not write a custom graph format or viewer; use `.cgl` plus `CracktroGraph`.**
- **MSAGL is always vendored.** Ship `engine/msagl.js` beside `graph.js`. Never load MSAGL, or any other graph
  library, from a CDN or a package manager at runtime. The scaffold copies the vendored files into a deck whose sources reference
  `CracktroGraph` or `graph.js` (or with `--with graph`).
- **Layout never runs on the page.** `CracktroGraph.layout()` starts a dedicated worker from `graph.js` itself
  (`new Worker(<graph.js URL>, { name: "cracktro-graph" })`), which imports `msagl.js` from beside it. No worker is
  built from a Blob or inline source, so a deck can serve `worker-src 'self'`. There is no main-thread fallback. For
  a host that cannot start that worker, such as a deck opened from `file://`, precompute the layout.
- **Precompute every graph whose data is known when the deck is built.** A precomputed layout appears instantly:
  the slide fetches one small file and draws it, with no worker, no `msagl.js` download and no layout wait. A live
  layout costs from a fraction of a second for small graphs to minutes for bundled massive ones, and it can differ
  between rehearsal and stage. Keep the graph beside the layout (`precomputed` + `graph`) so a stale layout is caught
  (see Precomputed layouts). Lay out live only for graphs that are built or edited while the deck runs.
- Build any extra graph UI with `CracktroDeck.h` / `CracktroDeck.s`, never `innerHTML`.

## Files

| File | Role |
|---|---|
| `engine/graph.js` | `CracktroGraph`: normalize, layout (worker), precompute keys, viewer, skins, slide. Classic script; it also loads in Node with `require()`. |
| `engine/msagl.js` | Vendored `@msagl/core` IIFE bundle (global `msagl`), generated. The first line records its provenance. |
| `engine/msagl-LICENSE.txt` | Licenses for every bundled package (MIT, plus Apache-2.0 for `reliable-random`). |
| `graph/vendor.mjs` | Rebuilds `msagl.js` reproducibly from pinned versions; `--check` verifies the committed file. |
| `graph/layout.mjs` | Offline precompute CLI: packed `.cgl` or JSON output, `--check` for CI, re-encodes existing layouts. |
| `graph/diagram.mjs` | Authoring-time layout of static diagrams or bundled routing between fixed SVG bounds (`diagram-layout.md`). |
| `graph/bench.mjs` | Measures fetch, decode, viewer build and first frame of layout files in Chrome. |
| `graph/tour.mjs` | Offline tour precompile CLI with `--check` for CI (see Tours). |
| `graph/gh-aw-go.mjs`, `graph/gh-aw-go.json` | The starter deck's demo data: a snapshot of gh-aw's real Go file dependency graph, extracted with gopls (`lsp.md`), and its generator (see Starter demo). |
| `engine/assets/graph/gh-aw-go.layout.cgl`, `…/gh-aw-go.tour.json` | That demo's precomputed packed layout and compiled tour, written by `graph/gh-aw-go.mjs`. |
| `graph/flow.mjs` | Design-time generator for the starter deck's small static demo, a SYNTHETIC release pipeline baked into its slide (see Starter demo). |
| `graph/graph.test.mjs`, `graph/diagram.test.mjs`, `graph/viewer.browser.test.mjs`, `graph/screen.browser.test.mjs`, `graph/lazy.browser.test.mjs` | Node and browser tests. The browser tests skip when Chrome is missing. |

## Putting a graph on a slide

Load `graph.js` after `runtime.js`. `msagl.js` is loaded by the worker, not by the page, so it needs no
`<script>` tag; it must sit beside `graph.js`. Precompute the layout (Precomputed layouts) and pass it as
`precomputed`, so the slide shows the graph instantly; the inline `graph` below then only guards against a stale
layout.

```js
const G = window.CracktroGraph;
CracktroDeck.slide(G.slide({
  id: "deps", title: "Who depends on the API",
  precomputed: "assets/graphs/deps.layout.cgl", // node <skill-dir>/graph/layout.mjs deps.json --out …/deps.layout.cgl
  graph: {                                     // the source graph, checked against the layout's key (or src: "deps.json")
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

## Clusters

Use `clusters` to make nested MSAGL subgraphs. A cluster has a unique `id`, an optional display `label`, and an optional
`parent` cluster id; nodes use `parent` to select their containing cluster. Edges continue to name leaf-node ids, so
MSAGL routes edges that cross cluster boundaries as part of the parent graph. Layout JSON and packed `.cgl` both carry
`clusters: [{ id, parent?, label, x, y, w, h }]`, and the viewer draws their frames in SVG and WebGL.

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

`graph/clusters-example.json` is a runnable three-repository example:
`node <skill-dir>/graph/layout.mjs <skill-dir>/graph/clusters-example.json --out clusters.layout.cgl`.
`graph/diagram.mjs` accepts the same hierarchy for automatic placement and includes frames in its JSON, SVG, and
layout-only output. Fixed placement is for authored rectangles and does not accept clusters. MSAGL exposes clusters as
nested `Graph` nodes; there is no separate `Subgraph` class or caller-created cluster-boundary port in the pinned API.

The slide lays out, or loads, its graph on first entry, shows a status line while it works, and cancels the worker if
you leave first. When a neighbouring slide is shown it fetches the data ahead of time, and it releases its WebGL
viewer once you move two slides away (see Loading). Story steps take part in deck navigation: Next advances the step before the slide changes, and
`steps()` reports progress. Slide options: `id` (required), `title`, `graph` / `layout` / `precomputed` / `src`,
`options`, `skin`, `renderer`, `threshold`, `labels`, `story`, `notes`, `reading`, `group`, `header`, `className`,
`embed` (a bare `div` to place inside another slide), `tour`, `release`. A step's `focus` takes node ids and `{ group }` entries,
which light every node in that group. To navigate the graph, with routed fly-throughs along paths, use a `tour`
instead of a `story` (see Tours).

## Loading

A graph never costs the deck's initial load or unrelated slides. `graph/lazy.browser.test.mjs` enforces this
contract on the starter deck:

- **Deck load.** Only the small slide script runs. No `graph.js`, `msagl.js`, `.cgl` layout, tour, avatar atlas,
  worker or WebGL context is requested or created. Load `graph.js` from the slide (as the starter slides do), never
  from `index.html`.
- **Neighbour (one slide away).** On the runtime's `cracktro:slide` event the slide loads `graph.js` and calls
  `prefetch()`. That fetches and decodes the layout and tour once, with no DOM, avatars or WebGL.
- **Entry.** The viewer, WebGL context and avatar/icon texture atlas are built only now, from the prefetched data.
  A layout that is not precomputed runs in a dedicated worker, which is terminated when it finishes or when you leave.
  A precomputed layout never loads `msagl.js`.
- **Two or more slides away.** `release()` destroys the viewer (it loses the WebGL context, deletes the atlas texture
  and removes the DOM) but keeps the decoded data, so re-entry rebuilds the viewer without fetching again. By default
  only WebGL viewers are released. Set `release: true` to release SVG viewers too, or `release: false` to keep a
  WebGL viewer alive. `release()` does nothing while the slide is active.

An embedding slide that creates `CracktroGraph.slide({ embed: true, ... })` itself should do the same: create it from
a neighbour's `cracktro:slide` event, call its `prefetch()`, and forward `enter` and `leave`.

## Tours

A tour is an ordered list of stops that the slide steps through with → / ←. The slide opens in the tour's start
state, by default the whole graph with nothing highlighted or selected, and every stop, the first included, is one →
press, so the deck's step pips count all of them; entering the slide backward lands on the last stop. Once the
graph has focus its ←/→ pan the camera, so a stepped graph slide sets `stepNav` and the deck dock shows previous and
next step buttons for the tour. Each stop is
framed and highlighted, selects only the nodes its `select` lists, and its
caption is announced to screen readers (it is never drawn: the slide's title and speaker notes carry the story). Path stops fly the camera along the routed edge curves from one node to the next.

```js
CracktroDeck.slide(G.slide({
  id: "deps", precomputed: "assets/graphs/deps.layout.cgl",
  tour: [                                       // or { start, stops: [...], directed: true }, a compiled tour, or a URL
    { caption: "The whole system" },            // no target: overview (fit)
    { rank: 3, caption: "The three hubs" },     // top-k by MSAGL pageRank
    { node: "api", neighbors: true, select: "api", caption: "The API and what it touches" },
    { group: "data", caption: "Every data store" },
    { path: ["web", "api", "db"], caption: "A request, end to end" },
  ],
}));
```

Stop fields: `node`, `nodes` (ids), `group`, `rank` (top-k nodes), `neighbors` (add direct neighbors), `path`
(two or more waypoints, joined by the shortest drawn route between each pair), `select` (ids: the stop's selected
nodes, marked over the highlighted ones; a stop without it selects nothing), `caption`, `zoom`, `padding`, `view`, and
`overview: true`. `view: { x, y, w, h }` (layout units) makes the camera show exactly that box, edge to edge and
ignoring insets, instead of fitting the stop's nodes: a zoomed-in opening stop, for instance. To capture one, zoom and
pan the viewer by hand and paste `slide.viewer.visible()`.

`{ start, stops }` sets the initial state, shown at once when the slide opens and again on ← from the first stop.
`start` takes the same fields as a stop, so `view` sets the opening zoom and pan, `node`/`nodes`/`group` frame and
highlight, `select` selects, and `caption` is announced:

```js
tour: {
  start: { view: { x: 10664, y: -6236, w: 5104, h: 5626 }, caption: "1,937 files" },  // zoomed in, nothing selected
  stops: [{ rank: 4, select: ["core/log"] }, { node: "core/log", neighbors: true }],
}
```

Targets combine; a stop with `group` and `path` frames the whole group while it flies the path.
`directed: true` on the tour makes paths follow edge direction. Unknown ids or groups and unreachable waypoints
throw with the stop number (or `start`). While a tour holds the view, hovering does not highlight; clicking a node
selects it as usual.

**Compilation uses MSAGL's native geometry, never on the page.** `CracktroGraph.tour(layout, spec, { signal })`
compiles the spec in a dedicated worker (the same one-shot worker as layout, terminated on answer or abort). There,
each routed edge's SVG path is rebuilt as an MSAGL `Curve` of `LineSegment` and `BezierSeg` parts. Shortest paths use
Dijkstra weighted by each curve's native arc `length`, curves walked against their direction use `reverse()`, and the
joined route is sampled at equal arc length with `getParameterAtLength` and `value`. `rank` uses MSAGL's `pageRank`,
which spreads rank over edges in both directions, so it ranks well-connected hubs rather than sinks. Frames are bounding
boxes of the stop's nodes. When workers are unavailable, `tourSync(null, layout, spec)` computes the same geometry
in plain JS, with polyline arc lengths and degree ranking, and `engine` records which one was used.

A compiled tour is JSON: `{ format: "cracktro-graph-tour", version, key, layout, spec, engine, stops, start? }`. Each
stop (and `start`) has `kind` (`overview`, `nodes` or `path`), `nodes`, `frame`, an optional `caption`, `zoom`,
`padding`, `view` and `select`, and, for paths,
`path`, `edges`, `route` (sampled `[x, y]` points), `length` and `marks` (each path node's arc fraction, so nodes
light up as the camera passes them). Its `key` hashes the layout key, the normalized spec and the MSAGL version.
A slide reuses a fresh compiled tour and recompiles a stale one from its embedded `spec`. Precompile it like a layout:

```sh
node <skill-dir>/graph/tour.mjs deps.layout.cgl deps.tour-spec.json --out deps.tour.json
node <skill-dir>/graph/tour.mjs deps.layout.cgl deps.tour-spec.json --out deps.tour.json --check   # exits 1 when stale
```

`view.play(stop, { position, animate, zoom, padding, onNode, onArrive })` plays one compiled stop on any viewer. Every
move between stops is a Google Earth style fly-to (van Wijk and Nuij's smooth zoom and pan): the camera zooms out
enough to keep both ends in view, pans, then zooms back in. A path stop is one continuous flight: from the current
view to each path node in turn, then to the stop's frame, with a single accelerate, cruise, decelerate profile, so
the camera never stops mid-route. The motion follows a few design rules:

- **Constant perceived speed.** Each hop's time is proportional to its fly-path length (about 1.7 s per unit, one
  unit being roughly a zoom e-fold or a screen panned), with at least 1.1 s per hop so each label can be read.
- **Context-preserving zoom.** The camera centers each path node at the readable zoom, but zooms out just enough to
  keep the previous and next path nodes on screen, so the audience sees where it came from and where it goes next.
- **One working zoom.** The walk stays within one zoom octave around those keyframes' geometric mean, so the camera
  glides at one working zoom instead of pumping in and out at every hop.

On the gh-aw graph this keeps the camera under about 0.6 screens per second of pan and one zoom octave per second.
A stop's frame uses the readable zoom: node labels render at the deck's body text size (the viewer's `readable`
option, default 28 px, scaled with the slide), so a focused node reads like the slide's text; `zoom` overrides it.
While the camera walks, the route is drawn as an accent trace that reaches each node as the camera centers it and
stays until the next stop, and only the edges the path walks light up, never every edge among the stop's nodes.
During a tour everything else dims further, so a dense graph's bundles fade behind the story.
Other tour moves take 1.8 s to 6 s (1 s plus about 1.7 s per unit of fly path), well over manual zoom and pan, so an
audience can follow the camera. `onNode(k, count)` fires as path node `k` lights up and `onArrive()` once the camera
settles; a stop interrupted by the next press never arrives. `slide()` forwards them as `onNode(k, count, index)` and
`onStop(stop, index)`, the hooks for sound cues. With
`prefers-reduced-motion`, or `animate: false`, it jumps straight to the frame. Every stop sets the caption (accessibility only, never drawn) and
announces "Stop n of N. caption" in the viewer's `aria-live` region. `slide.tour` returns the compiled tour once it
is loaded.

## Starter demo

The starter deck's `#feature-graph` slide (`starter/deck/feature-graph.js`) shows the workflow end to end. It uses the
REAL file-level dependency graph of github/gh-aw's Go code: 1,937 files and 11,120 call dependencies in eight package
groups, extracted with gopls through `lsp/lsp.mjs graph --level file --no-tests` (`lsp.md`). Nodes are colored by
package group (`groupOf`) and marked with an Octicon for their role (`ICONS`: entry point, engine, validation,
secrets, lock file, jobs, compiler, git, GitHub APIs, network, schedule, parser, linter, console). `graph/gh-aw-go.json`
records the gh-aw commit and server; an edge means a function in one file calls a function in the other, so calls
through interfaces or reflection are missing. Its layout is precomputed with MDS and bundled routing (`simplify: 2`), so
dependencies merge into trunks instead of a hairball. The slide loads `graph.js` lazily, from a neighbouring slide or on entry (see Loading), embeds
`CracktroGraph.slide({ embed: true, precomputed, tour })`, where `tour` is the URL of a precompiled tour, `TOUR` in
`graph/gh-aw-go.mjs`. It starts on a zoomed-in `view` of the dense middle of the graph with nothing selected, then
follows one `gh aw compile` in five stops, each selecting its subject: the CLI path from `cmd/gh-aw/main.go` to
`compileWorkflowFile` (`CLI_PATH`), parsing and schema validation into `pkg/parser` (`PARSE_PATH`), compiling through
`CompileWorkflowData` to `buildJobs` (`COMPILE_PATH`), the job builder files (`nodes: JOB_FILES`), and the lock-file
write and check (`nodes: LOCK_FILES`). The tour is `directed: true`, so the camera flies along the call edges in their
direction, and every hop is a real edge in the snapshot.
The slide's `STOPS` constant keeps the step count right before the tour file loads. The graph fills the entire
window (`screen: true`), the header floats over it, and an `inset` function keeps fits and stops below the header
and above the deck dock. It has no graph toolbar; the dock does that job. A dark scrim on the window-sized graph
layer deepens the ground and dims the backdrop grid, so the graph's edges are the only lines that read. With deck sound on (M), each
path node pings as the camera lights it (`sound.tourNode`) and each stop chimes when the camera arrives
(`sound.tourStop`); both are named sounds in `starter/deck.js`.

```sh
node <skill-dir>/graph/gh-aw-go.mjs           # re-lay out when stale (--force: always, about 8 minutes), then recompile the tour
node <skill-dir>/graph/gh-aw-go.mjs --check   # exits 1 when the committed layout or tour is missing or stale
node <skill-dir>/graph/gh-aw-go.mjs --refresh <gh-aw checkout> --tools <lsp tools>   # re-extract the snapshot with gopls first
```

`facts()` recomputes the numbers the captions quote, and `graph/graph.test.mjs` checks that the tour, the slide, its
`slides.md` entry, the committed layout and the compiled tour all agree with the generator. After `--refresh`, re-trace `CLI_PATH`,
`PARSE_PATH`, `COMPILE_PATH`, `JOB_FILES` and `LOCK_FILES` in the gh-aw source and update the captions together with the story. The voice track then needs rebuilding as well (voice.md).

### Small static demo

The next slide, `#feature-graph-flow` (`starter/deck/feature-graph-flow.js`), shows the other end of the scale: a
SYNTHETIC release pipeline of 37 steps and 57 dependencies in four stages (`graph/flow.mjs`). It does not use this
viewer at all. The layout runs at design time through `graph/diagram.mjs` (`diagram-layout.md`):
`algorithm: "layered"`, `routing: "auto"` (Sugiyama splines) and `direction: "LR"`. `flow.mjs` then splices the
`toJs` output into a generated block of the slide as ordinary `CracktroDeck.s(...)` calls. The slide loads no
`graph.js`, worker, MSAGL or layout asset.

Every box carries its stage as `data-step`, and every wire carries the later stage of its two ends, so
`reveal()` builds the pipeline stage by stage. It opens on the 4 triggers, and each → adds build, test, then ship.
Three highlight stops follow, through `lit` steps (`data-lit`): the test stage, the publish gate with its
neighbours, and one push followed through the gate to production. Everything else dims. A caption under the drawing
tracks each step.

Like `#feature-graph`, it fills the window. While the slide is active, the SVG moves to a fixed `.ct-gflow-screen`
layer just before the stage, sized to the window between the floating header and the caption, and it returns to the
slide on leave, so overviews and print keep the in-slide copy. The layer mirrors the slide's `data-step` and section
accent, so the stop CSS still applies. It has no scrim, so the slide's background is untouched. Its boxes use the starter's flow-diagram colors (`.ct-flow-svg` in `starter/deck.js`) and
its highlights use the section accent `var(--ac)`. Follow this pattern for small graphs that never change at run
time.

```sh
node <skill-dir>/graph/flow.mjs           # re-lay out and splice the generated block into the slide
node <skill-dir>/graph/flow.mjs --check   # exits 1 when the slide's generated block is stale
```

## Input

`{ nodes?, edges, directed? }` or a bare edge list `[[source, target, label?], …]`.

- Node: an id string, or `{ id, label?, group?, color?, shape?, image?, mascot?, icon?, evidence?, w?, h?, data? }`. Shapes:
  `box` (default), `round`, `ellipse`, `circle`, `diamond`, `point`. `group` picks a palette color and `color`
  overrides it.
- **Avatar nodes.** `image` is a URL, for example `https://avatars.githubusercontent.com/u/<id>?s=96`. A node with an
  image defaults to `shape: "circle"`. Its picture is cropped to cover the shape, and its label sits below the shape.
  Media nodes are `mediaSize` (default 40) layout units square, so MSAGL routes edges to the circle itself. Labels
  below a node are not layout obstacles, so leave `layerSep` room for them.
- **Mascot nodes.** `mascot: "mona"` or `"ducky"` is shorthand for the deck's bundled avatar
  (`assets/avatars/<name>.jpg`, `CracktroGraph.MASCOTS`), a round avatar node that needs no network or CORS. An
  explicit `image` wins; an unknown mascot is a diagnostic and draws a plain node.
- **Octicon nodes.** `icon` names a Cracktro Octicon (`CracktroDeck.aw.icons`, for example `pr`, `issue`, `repo`,
  `person`, `copilot`). In a `box` or `round` node, the icon sits before the label and widens the node. In a
  `circle`, `ellipse` or `diamond` node, it fills the centre like an avatar. Unknown names warn and draw nothing.
  When a node has both `image` and `icon`, the image wins.
- **Evidence nodes.** `evidence` is a `CracktroDeck.evidence` config (`{ kind, title, lines, first, href, … }`). The
  node draws with a dashed border and a pointer cursor. Clicking it, or pressing Enter on the selected node, opens
  the deck's Show evidence panel. An invalid config warns and the node stays plain. `normalize` drops a non-object
  `evidence` with a diagnostic.
- Edge: `[source, target, label?]` or `{ source, target, label?, group?, directed? }`. Edges to unknown ids create
  those nodes unless `strict: true`.
- `normalize()` never throws on bad input. It drops or merges entries and lists what it changed in `diagnostics`.

## Choosing layout and routing

Always pick the best-looking combination for the scenario, not the cheapest. Precompute (Precomputed layouts) so
layout cost is paid offline and never forces an uglier choice. Apply this preference order, in every MSAGL entry
point (`graph/layout.mjs`, `graph/diagram.mjs`, `CracktroGraph.layout()`):

1. **Layout: prefer `layered` (Sugiyama)** for any graph with a direction or hierarchy: dependencies, call graphs,
   pipelines, request paths, ownership and org trees, state machines. Use `force` only for genuinely undirected
   networks, and `mds` only when the graph is too large for layered layout to finish.
2. **Routing: edge bundling is always on.** Pass `routing: "bundled"` explicitly for every graph and diagram, with
   any layout and at any size: it merges edges that travel together into shared smooth trunks. Precompute with
   `simplify: 2` so bundling stays affordable on thousands of edges. If the bundler reports unrouted edges, fix the
   spacing (raise `nodeSep` / `layerSep`, adjust `edgePadding` / `edgeSeparation`) rather than turning bundling off.
3. **`rectilinear` only for known orthogonal scenarios**: circuit, wiring, network-rack or hardware schematics,
   swimlane, BPMN or flowchart-style process diagrams, UML-style class or component boxes, and grid-aligned panels
   where right-angle connectors are the expected visual language. Check the preview for jogs beside nodes.
4. **Unbundled curves (`sugiyama`, `spline`) only as a fallback** when bundling cannot route the graph even after
   spacing fixes.
5. **`straight` is the last option.** Use it only when nothing else finishes in an acceptable time and precomputing is
   impossible (a graph built or edited live), or for comparison while debugging. Never ship straight lines when a
   precomputed bundled layout is possible.

The `auto` defaults below do not always bundle (layered layouts route with `sugiyama`, and large graphs fall back to
`straight`), so always set `routing: "bundled"` explicitly.

## Layout options and massive graphs

| Option | Values | Default (`auto`) |
|---|---|---|
| `algorithm` | `layered` (Sugiyama), `mds`, `force` | `layered` when directed, `force` when undirected; `mds` above 2,000 nodes or 4,000 edges |
| `routing` | `sugiyama` (layered only), `spline`, `bundled`, `straight`, `rectilinear`, `none` | Layered: `sugiyama`, `straight` above 2,000 edges. Force and MDS: `bundled` up to 800 nodes + edges, `spline` up to 1,500, then `straight` |
| `direction` | `TB`, `LR`, `BT`, `RL` | `TB` (layered only) |
| `nodeSep`, `layerSep` | numbers | MSAGL defaults |
| `shape`, `fontSize`, `padding`, `minWidth`, `minHeight` | node sizing | `box`, 14, 10, 24, 20 |
| `mediaSize` | side of image and centred-icon nodes, in layout units | `40` |
| `simplify` | number (layout units) | `0.5`: routed polylines drop points closer than this to the drawn line; `0` keeps every point |
| `signal` | `AbortSignal` | Cancels the worker. |

Other routing names (case-insensitive MSAGL `EdgeRoutingMode` enum names, such as `sleeve`) pass through when present
in the MSAGL namespace used for layout. An enum entry alone does not guarantee that build implements the router; use a
compatible host build when needed and inspect its output and diagnostics.

The defaults follow MSAGL's own scaling advice. Layered layout is the right choice for hierarchies up to a couple of
thousand nodes, and `auto` routes it with `sugiyama`: MSAGL's layered splines, smooth curves that follow the layers.
`spline` is MSAGL's general obstacle-avoiding router; on a layered layout it draws mostly straight shortest paths,
so pass it only when that look is wanted. Beyond that, MDS with straight edges keeps layout times to seconds.
Force and MDS layouts scatter edges across each other, so `auto` bundles them while the graph is small enough:
`bundled` merges edges that travel together into shared trunks, at about three times the spline cost (2 s for 800
nodes + edges, 30 s for 1,000 nodes and 1,600 edges). For massive graphs:

1. **Precompute** (next section) so the audience never waits for layout and the graph appears instantly. Precomputing also makes `routing:
   "bundled"` affordable on thousands of nodes: the starter demo bundles gh-aw's 11,120 edges offline in about 8 minutes.
   Pass `simplify: 2` (or `--simplify 2`) to keep the bundled file small; dense bundles otherwise carry thousands of
   points per edge.
2. Only when the graph must be laid out live and is too large for bundling or splines, fall back to
   `routing: "straight"` with short or no labels. The WebGL viewer culls labels to what fits on screen anyway.
3. Tell the story with `focus` steps. The overview shows shape, and each step zooms in on a neighborhood.
4. Group nodes (`group`) rather than coloring them one by one, and keep groups to 8 or fewer so the palette stays
   distinguishable.
5. Give large graphs visual traits beyond color: an Octicon `icon` per node role, assigned by rules (for code,
   on the file path; see `lsp.md` "Build a code graph"), with about half the nodes left plain. Choose colors and
   icons before precomputing, since both are part of the layout key.

## Precomputed layouts

Precompute by default. A precomputed layout makes the graph appear instantly: the slide skips the worker, the
`msagl.js` download and the layout itself, and only fetches and draws one file. Write it as a packed `.cgl` file:

```sh
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.cgl --direction LR
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.cgl --check   # CI
node <skill-dir>/graph/layout.mjs old.layout.json --out <deck>/assets/graphs/deps.layout.cgl            # re-encode, no re-layout
```

The output format follows the `--out` extension (`.cgl` packed, anything else JSON) or `--format packed|json`.
Packed layouts are about a quarter of the JSON size, and the WebGL viewer builds its geometry from them directly
instead of parsing SVG path strings. `--precision <units>` (default `0.01`, lossless) quantizes packed coordinates;
`0.1` is about 13% smaller again and still sub-pixel at normal zoom. Measured on the former synthetic starter demo (2,400 nodes, 3,852
bundled edges; `node graph/bench.mjs`, Chrome with SwiftShader, median of 9 runs, gzip transfer):

| Layout | Bytes | Gzip | Viewer build | Fetch to first frame, loopback | Fetch to first frame, 40 Mbit/s |
|---|---|---|---|---|---|
| JSON, before packed support | 2,608,220 | 936,953 | 48 ms | 60 ms | 266 ms |
| Packed `.cgl` | 703,467 | 502,769 | 10 ms | 37 ms | 144 ms |

These numbers were measured before the demo's nodes gained Octicon chips. The icon names add 58 kB (8 kB gzipped),
and the wider chips re-route the bundles. With the Octicons, the file was 914,980 bytes (642,525 gzipped) and took
25 ms from fetch to first frame on loopback, or 177 ms at 40 Mbit/s. Adding the eight mascot maintainers re-routed it
again, to 956,549 bytes (681,895 gzipped).

**Size budget:** aim for at most 1 MB uncompressed per `.cgl` as a starting budget, not a format limit; also budget
the total deck assets and measure transfer size and first-frame time on the target device and network. Dense edge
routes can dominate even when node counts are modest. If a graph exceeds the budget, sample nodes and edges relevant
to the story or show representative subgraphs, simplify routed lines, or try coarser precision; verify that the
result remains faithful and legible. `graph/bench.mjs` measures sizes and rendering performance.

The same graph laid out live takes about a minute, which is why it ships precomputed.

Every layout records `key`, a content hash of the format version, the MSAGL version, the graph and the layout
options, together with the `options` it was made with. Use it on a slide in one of two ways:

- `precomputed: "…layout.cgl"` (or `.json`) alone: the layout is used as it is.
- `precomputed` **and** `graph`: the layout is used while `isStale(layout, graph)` is false. When the graph or
  options have changed, the slide warns (`onStale`), shows "precomputed layout is stale" and lays out again in the
  worker, keeping the precomputed options.

`--check` recomputes only the key and exits 1 when the file is missing or stale. It reuses the stored options unless
you pass different ones. Run it in CI next to the deck's other checks. The key is computed before label sizing, so a
layout made in Node matches the browser even though the browser measures text with a canvas. Precompute every graph
that is known when the deck is built. It is required when the deck must work from `file://` (no worker), and it is
the only way to keep the layout identical between rehearsal and stage.

API equivalents: `graphKey(graph, opts)`, `isStale(layout, graph, opts?)`, `resolve({ graph, layout, precomputed,
src }, opts)` and `load(url, opts)` (a packed or JSON layout is used as is; anything else is laid out in the worker).
`fetchLayout(url)` and `decodeLayout(bytes | text)` read either format, detecting packed files by their magic;
`encodeLayout(layout, { precision })` writes one.

### Using a host MSAGL build

The CLI commands use the vendored build; for a different build, precompute offline with the supported synchronous
API. Load a compatible `@msagl/core` namespace supplied by the host (ESM or a trusted IIFE loaded by the host) with
the same layout and geometry exports as the vendored build. For example, in a Node ESM script, adjust the imports and
paths to your host and installed skill:

```js
import { writeFileSync } from "node:fs";
import * as M from "./msagl-host.mjs";
import { Graph } from "./skills/cracktro/graph/layout.mjs";

const graph = { edges: [["a", "b"], ["b", "c"]] };
const layout = Graph.layoutSync(M, graph, { algorithm: "mds", routing: "sleeve" });
writeFileSync("graph.cgl", Graph.encodeLayout(layout, { precision: 0.1 }));
const tour = Graph.tourSync(M, layout, [{ path: ["a", "b", "c"] }]);
writeFileSync("graph.tour.json", JSON.stringify(tour) + "\n");
```

Use the resulting `.cgl` as `precomputed` and the tour JSON as `tour` with `CracktroGraph.slide`. The host build is
for offline computation only; the worker and both CLIs still use the vendored MSAGL. If a layout becomes stale, the
worker falls back to that vendored build, which may not support the same routing or produce the same result.
Layout and tour keys and their `engine.version` record Cracktro's vendored MSAGL version, **not** the host build's
identity. Track the host build separately and regenerate both layout and tour whenever it changes, even if `--check`
reports them current; a changed layout's geometry alone does not change its key.

## Layout format

`{ format: "cracktro-graph-layout", version: 1, key, options, engine: { name, version, algorithm, routing, ms },
directed, bbox: { x, y, w, h }, nodes, edges, diagnostics }`

- Node: `{ id, x, y, w, h, shape, label, group?, color?, image?, icon?, evidence?, data? }`, where `x` and `y` are
  the center and y grows downward. In packed files, `image`, `icon` and `evidence` travel in the header with the
  other per-node extras. They are part of `key` only when a graph uses them, so existing keys do not change.
- Edge: `{ source, target, d, arrow?, label?, lx?, ly?, group? }`. `d` is an SVG path using only `M`, `L`, `C` and
  `Z`. `arrow` is `[baseX, baseY, tipX, tipY]`.

`validateLayout()` rejects anything else. A layout is plain JSON, so other tools can produce one.

**Packed (`.cgl`)** is the same layout in binary: the bytes `CGLB`, a container version byte (1), three zero bytes, a
little-endian u32 length and a JSON header holding every non-numeric field (the `key`, `options`, `engine`, ids,
labels, groups and section sizes), followed by four sections of LEB128 varints: node columns (x, y as deltas, w, h,
shape, group), edge columns (source, target, arrow flag, op count), path ops (`M`, `L`, `C`, `Z`, one byte each) and
path coordinates (zigzag deltas, arrowheads included). Coordinates are integers in units of the precision, so the
default round trip reproduces the JSON exactly, and `isStale` reads the same `key`. `decodeLayout` returns an
ordinary layout object whose edges build `d` on first read, plus typed `paths` that `edgeGeometry()` turns into
WebGL buffers without touching strings. A packed file only holds layouts whose paths use absolute `M`, `L`, `C`
and `Z`, which is everything `layoutSync` writes.

## Viewer

`CracktroGraph.view(el, layout, opts)` mounts a viewer and returns
`{ el, renderer, layout, fit(), zoom(f), select(id), focus(ids, { neighbors, zoom, padding, animate, fit }),
caption(text), play(stop, opts), camera(), visible(), describe(), resize(), relocate(move), fullscreen(on?), isFullscreen(), textures(), destroy() }`. `focus` takes node ids and `{ group }` entries.

- **Renderer.** `renderer: "webgl"` is the default from the first step, regardless of graph size; an unavailable
  WebGL context or insufficient vertex-attribute support falls back to SVG. Explicit `renderer: "svg"` stays SVG;
  explicit `"auto"` preserves threshold-based selection (`threshold`, default 1,500 nodes + edges). SVG is crisp and inspectable. WebGL draws signed
  distance field (SDF) node shapes, line edges and arrowheads in a few draw calls, plus a culled 2D label overlay
  (`maxLabels`, default 400; `minLabelPx`, default 9; `labels: "auto" | "always" | "never"`). `readable`
  (default 28, the deck's body text size in CSS px, or a function returning screen px) sets the zoom that tour stops
  and `focus()` stop at, where labels match it; `slide({ readable })` measures it through the deck's current scale.
- **Toolbar** (`controls: false` hides it; slides hide it by default because one graph fills the slide and the
  Cracktro dock already zooms, searches and goes full screen, so pass `slide({ controls: true })` to bring it back): zoom −/+, Fit, full screen ⛶, a node search (Enter cycles through matches by label or id,
  Escape clears) and a node-count and renderer label. It is styled only with the deck's `--ui-line`, `--ui-bg`,
  `--ui-fg`, `--ui-hi` and `--ui-accent` tokens, so it matches the rest of the deck chrome. Fitted views start below
  the toolbar.
- **Captions** are for accessibility only: story and tour captions (and `caption(text)`) are announced in the
  viewer's `aria-live` region and returned by `describe()`, never drawn over the graph.
- **Interaction:** drag to pan, wheel to zoom (including macOS two-finger trackpad scrolling while hovering,
  without clicking or holding a modifier), double-click to fit, and click a node to select it and its neighbors.
  Scroll up to zoom in and down to zoom out around the pointer in both SVG and WebGL. Manual zoom interrupts
  camera animations; chart scrolling does not reach the deck, and scrolling over the toolbar or search stays unchanged.
  A click (on a node or empty space) never captures the pointer: capture starts only once a press moves into a pan,
  and the pan ends when the mouse button is up, even if the release happened outside the page.
  With nothing selected, focused or hovered, every node and edge is drawn in its dimmed, unselected state, so only
  what a selection, hover or tour stop lights stands out.
  Keys on the focused viewer: `+` / `-` zoom, `0` fit, arrow keys pan, `[` / `]` cycle through the selected node's neighbors (or all nodes), `f` full screen, `/` (in full screen) node search, Escape clears.
  Because the arrow keys pan, slides with steps set `stepNav`, and the deck dock shows step buttons.
- **Full screen** (`fullscreen: false` removes the button and the `f` key): the viewer fills the whole screen at the
  same framing and story step, then returns to its slide on Escape, `f`, the ⛶ button or `fullscreen(false)`.
  Deck slides are scaled with a transform, which traps `position: fixed`, so the viewer moves into a
  `.cg-fs` overlay (`role="dialog"`, `aria-modal`) on `<body>` that copies the slide's colors, fonts and an opaque
  background. It also asks for native browser full screen and falls back to filling the window when that is refused.
  Keys stay inside the overlay, so the deck cannot change slides underneath it, and leaving the slide or `destroy()`
  exits first. In full screen the toolbar (when shown) moves to the top left and drops its own search box.
  Full screen and the window-sized `screen` layer use the deck's light/dark theme from the moment they open:
  every resize re-reads the WebGL colors (nodes, edges, palette and a label halo that suits light or dark text),
  and under `body.light` the toolbar and search use the deck's light chrome. Theme changes while the view
  is open are not tracked until the next resize.
- **Node search in full screen** (`search: false` removes it): a compact combobox in the top right corner, shown
  only in full screen with either renderer. `/` focuses it. It matches node labels (and ids, at 0.8 of the score)
  with the same fuzzy matcher as the deck's slide search, `CracktroDeck.fuzzy`: every space-separated term must
  appear as letters in order inside a window of at most 1.5× its length, and tighter windows, word starts and
  earlier hits rank higher; ties go to shorter labels. Typing is debounced by 80 ms (`SEARCH_DEBOUNCE`) and ranked
  in a dedicated Web Worker named `cracktro-graph-search` (`graph.js` itself, with its own copy of the matcher), so a 2,400-node graph never
  blocks the page; without Workers it ranks on the page. The list shows the best 8 matches (`SEARCH_LIST`) with the
  matched letters in bold, and the count below says how many match. The listed nodes light up and are framed as
  the results update, with no selection needed, and the active option (Up/Down or the pointer) is also marked
  selected so it stands out; no match or an empty box drops that highlight. Enter or a click selects a node and zooms to it, and Escape clears the text, then a second Escape returns focus to
  the viewer (and a third leaves full screen). Keys typed in the box never reach the viewer or the deck.
- **Full bleed** for large graphs: `slide({ bleed: true })` makes the viewer fill the whole slide and floats the
  title over it. `view(el, layout, { inset })` (or `slide({ inset })` for embeds that lay out their own title) takes
  `{ top, bottom }` in screen px, or a function of the viewer's client rect that returns it. Those bands stay drawable, but the toolbar
  (when shown) moves inside them and fits and tour stops frame the space between, so nothing lands under the title. Full screen
  ignores the insets.
- **Entire window**: `slide({ screen: true })` goes past the slide's letterboxing. While the slide is active, the viewer
  moves to a fixed, window-sized `.cg-screen` layer (`data-graph` is the slide id, for styling a scrim) just under the
  deck's stage and above its backdrop. The slide's own content and the deck chrome stay on top, and the stage and slide
  let pointer events through to the graph. Leaving the slide puts the viewer back, so overviews, print and
  thumbnails keep the in-slide copy. Outside a deck stage it does nothing.
  `screen: n` moves the viewer to the layer only from story step `n` (or tour stop `n`; the tour's start state is
  `-1`) on, and stepping back before `n` returns it to the slide. The graph's own background (`--cg-bg`) fills the
  whole layer. Moves between the slide and the layer keep the camera continuous: the zoom stays the same and the
  graph stays where it is on screen (`relocate(move)` does this for any viewer you move in the page).
  With `screen: true`, a viewer first built in the layer still opens fitted to the whole window. With `screen: n`,
  a viewer first built in the layer opens on its home view (`view(el, layout, { home })`, a function returning the
  in-slide box's client rect): the camera that draws the graph exactly where an in-slide fit would, so the first frame
  matches the slide's thumbnail with no jump or blank frame. A story step with no focus then glides to fill the
  window. While the camera rests on that home view or on a fit, resizing the window re-fits it; once you pan, zoom
  or play a stop, a resize keeps the same part of the graph in view.
  The host is `role="application"`, and selections are announced in an `aria-live` region. `describe()` gives a
  text summary for the reading view.
- `onSelect(node | null)` reports selections. `onOpen(node)` runs when an `evidence` node is clicked or opened with
  Enter. Outside a deck built with `CracktroDeck.create()`, there is no evidence panel, so this is the hook.
- **Images and icons.** SVG fills a media shape with one `<pattern>` per URL. WebGL packs every distinct image,
  icon and styled sprite into one mipmapped texture atlas, with 128 px cells (32 px when there are many) in a texture
  of at most 2,048 px. Media nodes use styled sprites; icon chips keep their normal leading icon at readable scales
  and become compact, centered sprites when their height falls below 24 CSS pixels. Sprites stay at least 24 CSS
  pixels across, including on high-DPI screens; plain nodes keep their original size. The atlas repaints styled cells
  only when resolved theme/palette colors change or their image loads, never on a camera change. Avatars show a
  supplied `icon`, or the `person` glyph, until the image loads and on load failure. Unknown icons warn and keep
  the node fill rather than blocking the remaining cells.
  Engine marks (`icon: "claude"`, `"copilot"`, etc., with `shape: "circle"`) use `CracktroDeck.aw.brand()` and
  `aw.fg()` colors. Use the engine name as the icon, not an operation glyph, to make engine changes visible.
  People can use `image: CracktroDeck.aw.avatars[name]` with an optional fallback `icon`.
  Entries past the atlas's capacity keep their plain fill and warn. Images load at most 8 at a time with
  `crossOrigin="anonymous"`, so they must come from the deck's origin, a `data:` URL, or a host that sends CORS
  headers. GitHub avatars do. `textures()` returns the atlas counters `{ entries, cell, size, loaded, failed,
  dropped }`, or `null` with the SVG renderer. Selection, focus and dimming apply to pictures and icons the same way
  as to plain fills.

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

The viewer and `slide()` never draw a card border or rounded frame around the graph: the `.cg` host is a borderless
fill of `--cg-bg` (its only outline is the 2px keyboard focus ring). A slide that wants a framed card adds the border
on its own container, for example `.my-graph { border: 1px solid #3d444d; border-radius: 16px; overflow: hidden; }`.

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
never loads `msagl.js` (layout is worker-only), the SVG and WebGL views, search, the full-screen node search (worker, options, highlight, key isolation), focus, a 3,000-node MDS layout,
cancellation, stale-layout fallback, slide story steps, and tours compiled in the worker and played along their route.
`screen.browser.test.mjs` checks the window-sized `screen` layer: `screen: n` from step `n`, camera continuity in and
out, `screen: true` opening fitted to the window, the home view's in-slide framing for `screen: n` and re-fitting on
resize.
`lazy.browser.test.mjs` drives the starter deck and checks the Loading contract: no graph asset, worker or WebGL
context on deck load, prefetch from the neighbour slide, viewer and atlas only on entry, release two slides away, and
rebuilding without fetching again.
