---
keywords: graph tours, camera stops, playback, motion, compilation, geometry
---

# Graph tours

Define ordered [graph](graph.md) stops for → / ← navigation.

## Behavior

- Default: whole graph, no highlights/selection. One → and pip per stop including first. Backward entry → last stop.
- Graph focused → ←/→ pan. Stepped slides set `stepNav` for dock buttons.
- Frame/highlight each stop. Select only `select` ids. Caption announced, never drawn; use title and notes.
- Tour hold → no hover highlight; click still selects.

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

- `group` + `path` → frame group, fly path.
- `{ start, stops }`: show `start` (stop fields) on open and ← from first stop.
- `directed: true` → follow edge direction.
- Unknown ids/groups or unreachable waypoints → throw with stop number or `start`.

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

- Use van Wijk–Nuij flight: zoom out for both ends → pan → zoom in.
- Path: current view → each node → stop frame. Accelerate/cruise/decelerate once; no mid-route stops.
- Speed limits (keep when changing motion):
  - Hop time ∝ fly-path length, ~1.7 s per unit (≈ one zoom e-fold or one screen panned), min 1.1 s per hop.
  - Centre each path node at the readable zoom, but zoom out just enough to keep previous and next path nodes on screen.
  - Stay within one zoom octave around the keyframes' geometric mean (no pumping).
  - Result on gh-aw: < ~0.6 screens/s pan and < 1 octave/s zoom. Other moves take 1.8–6 s (1 s + ~1.7 s/unit).
- Stop frames use the readable zoom (labels at the deck's body size, viewer `readable`, default 28 px, slide-scaled); `zoom` overrides.
- Trace each centered node until next stop. Light walked edges only; dim rest.
- Hooks: `onNode(k, count)` as path node `k` lights; `onArrive()` once settled (an interrupted stop never arrives). `slide()` forwards `onNode(k, count, index)` and `onStop(stop, index)` for sound cues.
- `prefers-reduced-motion` or `animate: false` jumps straight to the frame.
- Each stop announces "Stop n of N. caption" in the viewer's `aria-live` region. `slide.tour` returns the compiled tour once loaded.
