---
keywords: MSAGL, benchmarks, workers, performance, DAG, network, timings
---

# Performance and workers

Historical `@msagl/core` 1.1.25 timings, before 1.1.28 layered ordering/PivotMDS optimizations. Not current limits. Decks → [graph-layout.md](../../graph-layout.md); precompute large graphs.

## Benchmarks

Node 26, Apple-silicon laptop, ms. Each run builds the geometry graph, runs `layoutGeomGraph` and routes every edge. Nodes 26–28 px tall. "DAG" = random layered DAGs, ~1.5 edges/node; "network" = community-structured undirected, ~1.25 edges/node.

### Layered (`SugiyamaLayoutSettings`) on DAGs

| Nodes | SugiyamaSplines | Spline | StraightLine | Sleeve |
|---|---|---|---|---|
| 200 | 94 | 256 | 71 | 97 |
| 1 000 | 446 | 1 870 | 373 | 557 |
| 2 000 | 1 648 | 9 150 (620 MB) | 1 635 | 2 227 |

- At 1k–2k nodes output is extremely wide (~27k × 2k units): prefer LR or force.
- `SplineBundling` at 1k nodes: 6.6 s.
- Non-DAGs: a 2k-node cyclic/undirected network took **66 s** (cycle removal and crossing reduction blow up). Layered only for mostly-DAGs up to ~1000 nodes.

### Force (`FastIncrementalLayoutSettings`) on networks

| Nodes | None | StraightLine | Sleeve | Spline |
|---|---|---|---|---|
| 1 000 | 801 | 953 | 898 | 1 573 |
| 5 000 | – | 1 682 | 2 719 | 6 969 (675 MB) |
| 10 000 | 3 771 | 3 693 | 6 408 | – |
| 20 000 | 9 175 | 10 632 | 29 697 (913 MB) | – |

Bundling: 486 ms at 200 nodes, 2 987 ms at 1k.

### MDS (`MdsLayoutSettings`) on networks

| Nodes | None | StraightLine | Sleeve | Spline |
|---|---|---|---|---|
| 1 000 | 686 | 827 | 869 | 1 553 |
| 5 000 | 727 | 926 | 2 230 | 6 578 |
| 10 000 | 1 904 | 2 082 | 6 509 | 16 375 (1.2 GB) |
| 20 000 | 6 866 | 6 851 | 21 680 | – |

### Takeaways

- Large graphs → routing dominates. `Spline` time/memory superlinear. Above ~300 nodes → `Sleeve`; above ~3000 → `StraightLine`; above ~5000 → MDS over force.
- `EdgeRoutingMode.None` first → [second-pass routing](edge-routing.md#two-phase-layout-and-re-routing).

## Cracktro worker and precompute path

- Run `node <skill-dir>/scaffold.mjs --with graph`, then `CracktroGraph` + `graph/layout.mjs` ([graph.md](../../graph.md)) or `graph/diagram.mjs` ([diagram-layout.md](../../diagram-layout.md)).
- Cracktro owns lifecycle/cancellation. Engine worker imports scaffolded `msagl.js` only. No custom, Blob or inline workers, upstream bundles or CDNs.
