# Graph tours

Part of [graph.md](graph.md). A tour is an ordered list of stops the slide steps through with → / ←.

## Behavior

- The slide opens in the tour's start state (default: whole graph, nothing highlighted or selected). Every stop, the first included, is one → press, so deck step pips count all of them. Entering backward lands on the last stop.
- Once the graph has focus its ←/→ pan the camera, so a stepped graph slide sets `stepNav` and the deck dock shows step buttons.
- Each stop is framed and highlighted, selects only the nodes in its `select`, and its caption is announced to screen readers, never drawn (title and notes carry the story).
- While a tour holds the view, hover does not highlight; click still selects.

```js
CracktroDeck.slide(G.slide({
  id: "deps", precomputed: "assets/graphs/deps.layout.cgl",
  tour: [                                       // or { start, stops, directed: true }, a compiled tour, or a URL
    { caption: "The whole system" },            // no target: overview (fit)
    { rank: 3, caption: "The three hubs" },     // top-k by MSAGL pageRank
    { node: "api", neighbors: true, select: "api", caption: "The API and what it touches" },
    { group: "data", caption: "Every data store" },
    { path: ["web", "api", "db"], caption: "A request, end to end" },
  ],
}));
```

## Stop fields

| Field | Meaning |
|---|---|
| `node`, `nodes` | Ids to frame and highlight. |
| `group` | Every node in the group. |
| `rank` | Top-k nodes by rank. |
| `neighbors` | Add direct neighbors. |
| `path` | ≥ 2 waypoints, joined by the shortest drawn route between each pair. |
| `select` | Ids marked selected over the highlight; omitted → nothing selected. |
| `caption`, `zoom`, `padding`, `overview: true` | As named. |
| `view: { x, y, w, h }` | Layout-unit box shown exactly, edge to edge, ignoring insets. Capture by zooming/panning by hand and pasting `slide.viewer.visible()`. |

- Targets combine: `group` + `path` frames the group while flying the path.
- `{ start, stops }`: `start` (same fields as a stop) shows at once on open and again on ← from the first stop.
- `directed: true` on the tour makes paths follow edge direction.
- Unknown ids/groups and unreachable waypoints throw with the stop number (or `start`).

```js
tour: {
  start: { view: { x: 10664, y: -6236, w: 5104, h: 5626 }, caption: "1,937 files" },  // zoomed in, nothing selected
  stops: [{ rank: 4, select: ["core/log"] }, { node: "core/log", neighbors: true }],
}
```

## Compilation (worker, MSAGL geometry)

- `CracktroGraph.tour(layout, spec, { signal })` compiles in the same one-shot dedicated worker as layout (terminated on answer or abort), never on the page.
- In the worker: each routed edge's path is rebuilt as an MSAGL `Curve` of `LineSegment` / `BezierSeg`; shortest paths use Dijkstra weighted by native arc `length`; reversed curves use `reverse()`; the joined route is sampled at equal arc length with `getParameterAtLength` / `value`.
- `rank` uses MSAGL `pageRank` over edges in both directions (ranks hubs, not sinks). Frames are bounding boxes of the stop's nodes.
- Without workers, `tourSync(null, layout, spec)` computes the same geometry in plain JS (polyline lengths, degree ranking); `engine` records which ran.
- Compiled tour JSON: `{ format: "cracktro-graph-tour", version, key, layout, spec, engine, stops, start? }`.
  - Each stop / `start`: `kind` (`overview` | `nodes` | `path`), `nodes`, `frame`, optional `caption`, `zoom`, `padding`, `view`, `select`; paths add `path`, `edges`, `route` (sampled `[x, y]`), `length`, `marks` (each path node's arc fraction).
  - `key` hashes the layout key, normalized spec and MSAGL version. A slide reuses a fresh tour and recompiles a stale one from its embedded `spec`.

```sh
node <skill-dir>/graph/tour.mjs deps.layout.cgl deps.tour-spec.json --out deps.tour.json
node <skill-dir>/graph/tour.mjs deps.layout.cgl deps.tour-spec.json --out deps.tour.json --check   # exits 1 when stale
```

## Playback and motion

`view.play(stop, { position, animate, zoom, padding, onNode, onArrive })` plays one compiled stop on any viewer.

- Every move is a van Wijk–Nuij smooth zoom-and-pan fly-to: zoom out to keep both ends in view, pan, zoom in.
- A path stop is one continuous flight (current view → each path node → stop frame) with one accelerate/cruise/decelerate profile; it never stops mid-route.
- Speed limits (keep when changing motion):
  - Hop time ∝ fly-path length, ~1.7 s per unit (≈ one zoom e-fold or one screen panned), min 1.1 s per hop.
  - Centre each path node at the readable zoom, but zoom out just enough to keep previous and next path nodes on screen.
  - Stay within one zoom octave around the keyframes' geometric mean (no pumping).
  - Result on gh-aw: < ~0.6 screens/s pan and < 1 octave/s zoom. Other moves take 1.8–6 s (1 s + ~1.7 s/unit).
- Stop frames use the readable zoom (labels at the deck's body size, viewer `readable`, default 28 px, slide-scaled); `zoom` overrides.
- During a walk an accent trace reaches each node as the camera centers it and stays until the next stop; only walked edges light; everything else dims further.
- Hooks: `onNode(k, count)` as path node `k` lights; `onArrive()` once settled (an interrupted stop never arrives). `slide()` forwards `onNode(k, count, index)` and `onStop(stop, index)` for sound cues.
- `prefers-reduced-motion` or `animate: false` jumps straight to the frame.
- Each stop announces "Stop n of N. caption" in the viewer's `aria-live` region. `slide.tour` returns the compiled tour once loaded.
