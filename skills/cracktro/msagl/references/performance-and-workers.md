# Performance and workers

This is an upstream API reference for Cracktro's pinned engine, not a deck
integration recipe. For deck work, scaffold Cracktro and use
[`graph.md`](../../graph.md) or [`diagram-layout.md`](../../diagram-layout.md);
do not install or bundle `@msagl/core` directly.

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

## Cracktro worker and precompute path

Cracktro already handles the worker lifecycle, cancellation and vendored
engine. Run the scaffold from the consuming repository after discovering its
layout:

```sh
node <skill-dir>/scaffold.mjs --with graph
```

For static diagrams, use `graph/diagram.mjs`; for a graph viewer, use
`CracktroGraph` and precompute known data with `graph/layout.mjs`. The graph
worker is an engine-owned file and imports only the scaffolded `msagl.js`.
Do not create a custom worker, copy an upstream bundle, use Blob or inline
worker source, or load MSAGL from a CDN. See [`graph.md`](../../graph.md) for
the supported lifecycle and [`diagram-layout.md`](../../diagram-layout.md) for
static diagrams.

The benchmarks above describe upstream layout behavior only. Follow Cracktro's
layout and routing choices in `graph.md`; for large graphs, precompute so
layout cost does not affect the presentation.
