---
keywords: graph slides, placement, loading, options, graph.js
---

# Graph slides: placement, options and loading

Shared rules: [graph.md](graph.md).

## Putting a graph on a slide

- Load `graph.js` from the slide after `runtime.js`, never from `index.html`. Keep `msagl.js` beside it for worker import; no `<script>` tag.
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
- `focus`: node ids or `{ group }` (all members).
- Next advances steps before slides. `steps()` reports progress.
- Routed paths → [`tour`](graph-tours.md), not `story`.
- First entry → status line during layout/load. Leave early → cancel worker.

## Loading

Keep graphs off initial load and unrelated slides (`graph/lazy.browser.test.mjs`):

| When | What happens |
|---|---|
| Deck load | Only the small slide script runs. No `graph.js`, `msagl.js`, `.cgl`, tour, avatar atlas, worker or WebGL context. |
| Neighbour (one slide away) | `cracktro:slide` → load `graph.js`, call `prefetch()`; fetch/decode layout and tour once. No DOM, avatars or WebGL. |
| Entry | Build viewer, WebGL context and atlas from prefetched data. Live layout → dedicated worker until finish/leave. Precomputed → no `msagl.js`. |
| Two or more slides away | `release()` drops viewer, WebGL context, atlas and DOM; retain decoded data. Default WebGL only; `release: true` includes SVG, `release: false` retains WebGL. Active slide → no-op. |

- Embed via [lazy engine adapter](mechanics-lifecycle.md#lazy-slide-engines): `"graph"`, `prewarm: "mount"`.
  In `mount`, append `CracktroGraph.slide` element; return handle.
  Adapter calls `prefetch()` on approach, forwards `enter` / `leave`.
