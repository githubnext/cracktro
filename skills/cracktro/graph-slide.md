# Graph slides: placement, options and loading

Part of [graph.md](graph.md). Shared rules live there.

## Putting a graph on a slide

- Load `graph.js` from the slide after `runtime.js`, never from `index.html`. `msagl.js` needs no `<script>` tag; it must sit beside `graph.js` (the worker imports it).
- Pass a precomputed layout ([graph-layout.md](graph-layout.md#precomputed-layouts)); the inline `graph` (or `src`) only guards against a stale layout.

```js
const G = window.CracktroGraph;
CracktroDeck.slide(G.slide({
  id: "deps", title: "Who depends on the API",
  precomputed: "assets/graphs/deps.layout.cgl", // node <skill-dir>/graph/layout.mjs deps.json --out …/deps.layout.cgl
  graph: {                                     // source graph, checked against the layout's key (or src: "deps.json")
    nodes: [{ id: "api", group: "svc" }, { id: "db", shape: "ellipse", group: "data" }, "cache"],
    edges: [["api", "db", "reads"], ["api", "cache"], ["cache", "db"]],
  },
  options: { direction: "LR" },                // layout options (graph-layout.md)
  skin: "blueprint",                           // or an object (graph-viewer.md#skins)
  story: [
    { caption: "The whole system" },
    { focus: "api", neighbors: true, caption: "The API and what it touches" },
    { focus: ["cache", "db"], zoom: 3, caption: "The hot path" },
    { focus: [{ group: "data" }, "api"], caption: "Every data store, and the API" },
  ],
  notes: "…",
}));
```

- Slide options: `id` (required), `title`, `graph` / `layout` / `precomputed` / `src`, `options`, `skin`, `renderer`, `threshold`, `labels`, `story`, `notes`, `reading`, `group`, `header`, `className`, `embed` (a bare `div` to place inside another slide), `tour`, `release`, plus viewer options `controls`, `readable`, `bleed`, `inset`, `screen` ([graph-viewer.md](graph-viewer.md)).
- A step's `focus` takes node ids and `{ group }` entries (lights every node in the group).
- Story steps join deck navigation: Next advances the step before the slide changes; `steps()` reports progress.
- For routed fly-throughs along paths, use `tour` instead of `story` ([graph-tours.md](graph-tours.md)).
- On first entry the slide lays out or loads its graph, shows a status line, and cancels the worker if you leave first.

## Loading

A graph never costs the deck's initial load or unrelated slides. `graph/lazy.browser.test.mjs` enforces this on the starter deck:

| When | What happens |
|---|---|
| Deck load | Only the small slide script runs. No `graph.js`, `msagl.js`, `.cgl`, tour, avatar atlas, worker or WebGL context. |
| Neighbour (one slide away) | On the runtime's `cracktro:slide` event the slide loads `graph.js` and calls `prefetch()`: fetch and decode layout and tour once; no DOM, avatars or WebGL. |
| Entry | Viewer, WebGL context and avatar/icon atlas are built now from prefetched data. A non-precomputed layout runs in a dedicated worker, terminated on finish or leave. A precomputed layout never loads `msagl.js`. |
| Two or more slides away | `release()` destroys the viewer (loses WebGL context, deletes atlas texture, removes DOM) but keeps decoded data, so re-entry does not refetch. Default: only WebGL viewers release; `release: true` also releases SVG, `release: false` keeps WebGL alive. No-op while the slide is active. |

- Embedding slide: use [the lazy engine adapter](mechanics-lifecycle.md#lazy-slide-engines) with `"graph"` and `prewarm: "mount"`. Append the embedded `CracktroGraph.slide` element and return its handle from `mount`; the adapter calls `prefetch()` on approach and forwards `enter` / `leave`.
