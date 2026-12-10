# Performance and workers

## Benchmarks (`@msagl/core` 1.1.25)

Measured on Node 26 on an Apple-silicon laptop, in milliseconds. Each run
built the geometry graph, ran `layoutGeomGraph`, and routed every edge.
Nodes were 26–28 px tall. "DAG" means random layered DAGs with about 1.5
edges per node; "network" means community-structured undirected graphs with
about 1.25 edges per node.

### Layered (`SugiyamaLayoutSettings`) on DAGs

| Nodes | SugiyamaSplines | Spline | StraightLine | Sleeve |
|---|---|---|---|---|
| 200 | 94 | 256 | 71 | 97 |
| 1 000 | 446 | 1 870 | 373 | 557 |
| 2 000 | 1 648 | 9 150 (620 MB) | 1 635 | 2 227 |

- **Very wide output.** At 1k–2k nodes the layout is extremely wide (around
  27k × 2k units). Prefer LR direction or a force layout there.
- **Bundling is slow.** Layered with `SplineBundling` at 1k nodes took 6.6 s.
- **Avoid layered layout for non-DAGs.** A 2k-node cyclic or undirected
  network took **66 s**, because cycle removal and crossing reduction blow up.
  Use layered layout only for graphs that are mostly DAGs, up to about 1000
  nodes.

### Force (`FastIncrementalLayoutSettings`) on networks

| Nodes | None | StraightLine | Sleeve | Spline |
|---|---|---|---|---|
| 1 000 | 801 | 953 | 898 | 1 573 |
| 5 000 | – | 1 682 | 2 719 | 6 969 (675 MB) |
| 10 000 | 3 771 | 3 693 | 6 408 | – |
| 20 000 | 9 175 | 10 632 | 29 697 (913 MB) | – |

Bundling took 486 ms at 200 nodes and 2 987 ms at 1k nodes.

### MDS (`MdsLayoutSettings`) on networks

| Nodes | None | StraightLine | Sleeve | Spline |
|---|---|---|---|---|
| 1 000 | 686 | 827 | 869 | 1 553 |
| 5 000 | 727 | 926 | 2 230 | 6 578 |
| 10 000 | 1 904 | 2 082 | 6 509 | 16 375 (1.2 GB) |
| 20 000 | 6 866 | 6 851 | 21 680 | – |

### Takeaways

- **Routing dominates on large graphs.** `Spline` routing is superlinear in
  both time and memory. Above about 300 nodes use `Sleeve`, and above about
  3000 use `StraightLine`. Above about 5000 nodes, pick MDS over force.
- **Lay out first, route later.** With `EdgeRoutingMode.None`, show the nodes
  first, then route in a second pass (see
  [edge-routing](edge-routing.md#two-phase-layout-and-re-routing)).
- **Silence console noise.** The library calls
  `console.time`/`console.timeEnd` (for example `SplineRouter: …ms` and
  `SleeveRouter CDT/routing`). Stub those out in the worker if the noise
  matters.

## Run layout in a Web Worker

Layout is synchronous and CPU-bound, and `CancelToken` is ignored by the
layered and force engines (see [gotchas](gotchas.md#canceltoken-is-ignored)),
so the only reliable way to keep the UI responsive and cancel a stale layout
is a dedicated worker plus `worker.terminate()`.

`@msagl/core` ships two builds:

- `dist/index.js`: ESM, for bundlers and module workers. It has four small
  runtime dependencies.
- `dist.min.js`: a self-contained IIFE of about 780 KB that assigns every
  export to `globalThis.msagl`, for classic workers via `importScripts`.

Keep the worker protocol plain JSON (sizes in, positions and SVG paths out), as
`examples/good-defaults.mjs` does, so nothing MSAGL-specific crosses the
boundary:

```js
// layout-worker.js (classic worker)
importScripts('/vendor/msagl-core.min.js')            // copy of @msagl/core/dist.min.js
console.time = console.timeEnd = () => {}
const m = self.msagl
self.onmessage = ({data: {id, input}}) => {
  try {
    self.postMessage({id, result: layoutGraph(m, input)})  // the good-defaults logic, using m.* instead of imports
  } catch (error) {
    self.postMessage({id, error: String(error)})
  }
}
```

```js
// main thread: newest request wins
let worker, seq = 0
export function layout(input) {
  worker?.terminate()                                 // cancel any in-flight layout
  worker = new Worker('/layout-worker.js')
  const id = ++seq
  return new Promise((resolve, reject) => {
    worker.onmessage = ({data}) => (data.id === id ? (data.error ? reject(new Error(data.error)) : resolve(data.result)) : null)
    worker.onerror = reject
    worker.postMessage({id, input})
  })
}
```

Validated equivalent: a Node `worker_threads` worker evaluating
`dist.min.js` laid out a graph through `globalThis.msagl`, and calling
`terminate()` on a 2k-node layered layout stopped it at 500 ms.

Other notes:

- **Reuse the worker when nothing is in flight.** Creating one costs one
  parse of the 780 KB bundle.
- **Cross-origin workers.** `@msagl/renderer-common` (`src/layout.ts`,
  `layoutGraphOnWorker`) creates its worker from a blob URL so it works
  cross-origin. It supersedes in-flight requests by clearing the handlers and
  calling `terminate()`.
- **What `graphToJSON`/`parseJSON` keep.** `@msagl/parser` can serialise a
  whole `Graph` with its geometry, but `graphToJSON`/`parseJSON` don't
  preserve `geomGraph.layoutSettings`, and `EdgeRoutingSettings.toJSON` loses
  the `Sleeve` mode. Plain JSON in and out is simpler and smaller.
- **Transfer large results cheaply.** For very large results, send typed
  arrays (`Float64Array` of node x/y) as transferables, and send edge paths as
  strings.
