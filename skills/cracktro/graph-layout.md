---
keywords: graph layout, routing, MSAGL upgrade, precompute, massive graphs, icon layout
---

# Graph layout: choosing, precomputing, upgrading MSAGL

Shared rules: [graph.md](graph.md).

## Choosing layout and routing

Precompute for visual quality across `graph/layout.mjs`, `graph/diagram.mjs` and `CracktroGraph.layout()`:

1. Directed/hierarchical → `layered` (Sugiyama). `force` only undirected; `mds` only if layered stalls.
2. **Always pass `routing: "bundled"` explicitly**, any size/layout. `auto` can select `straight`.
   Unrouted edges → fix `nodeSep` / `layerSep`, `edgePadding` / `edgeSeparation` first.
3. `rectilinear` only for orthogonal schematics, swimlanes, BPMN, flowcharts, UML boxes or grids.
   Preview for jogs beside nodes.
4. Bundling still fails → `sugiyama` or `spline`.
5. `straight` only for debugging or live graphs where precomputation impossible and all else fails.

## Layout options

| Option | Values | Default (`auto`) |
|---|---|---|
| `algorithm` | `layered`, `mds`, `force` | `layered` directed, `force` undirected; `mds` above 2,000 nodes or 4,000 edges |
| `routing` | `sugiyama` (layered only), `spline`, `bundled`, `straight`, `rectilinear`, `none` | Layered: `sugiyama`, `straight` above 2,000 edges. Force/MDS: `bundled` up to 800 nodes + edges, `spline` up to 1,500, then `straight` |
| `direction` | `TB`, `LR`, `BT`, `RL` | `TB` (layered only) |
| `nodeSep`, `layerSep` | numbers | MSAGL defaults |
| `shape`, `fontSize`, `padding`, `minWidth`, `minHeight` | node sizing | `box`, 14, 10, 24, 20 |
| `mediaSize` | image / centred-icon node side, layout units | `40` |
| `simplify` | layout units | `0.5`: drop polyline points closer than this to the line; `0` keeps all |
| `signal` | `AbortSignal` | Cancels the worker |

- Other MSAGL `EdgeRoutingMode` names (e.g. `sleeve`) pass through case-insensitively if present.
  Enum ≠ implementation; inspect output and diagnostics.
- `sugiyama` follows layers. `spline` avoids obstacles, often straight on layered graphs.
- Bundling costs ~3× splines (2 s for 800 nodes + edges; 30 s for 1,000 nodes / 1,600 edges).

## Massive graphs

1. Precompute with `simplify: 2` (`--simplify 2`) to prune dense paths. gh-aw: 11,120 edges ≈ 8 min.
2. Live graph too large for bundling/splines → `routing: "straight"`, short/no labels.
3. `focus` steps or tour: overview → neighborhoods.
4. Color by `group`, ≤ 8 groups.
5. Assign [semantic icons](icons.md) by role, or legacy Octicons by [file path](lsp.md#build-a-code-graph).
   Leave ~half plain. Pick colors/icons before precomputing; both affect key.
   State and mode preserve geometry but invalidate stale serialized badges.
   For external `.cgl` files declare icon packs in the slide source before scaffolding.

## Precomputed layouts

Precompute by default. One file, no worker or `msagl.js`. Serve the deck over HTTP(S).

```sh
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.cgl --direction LR
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.cgl --check   # CI
node <skill-dir>/graph/layout.mjs old.layout.json --out <deck>/assets/graphs/deps.layout.cgl            # re-encode, no re-layout
```

- Format follows `--out` extension (`.cgl` packed, else JSON) or `--format packed|json`. Packed ≈ ¼ of JSON and the WebGL viewer builds geometry from it directly.
- `--precision <units>`: default `0.01` (lossless); `0.1` is ~13% smaller, still sub-pixel at normal zoom.
- **Size budget:** target ≤ 1 MB uncompressed per `.cgl`; budget total assets too.
  Dense routes dominate. Over budget → sample relevant subgraphs, simplify routes or lower precision.
  Check fidelity and legibility. Measure fetch, decode, viewer build and first frame with
  `graph/bench.mjs` in Chrome on target device/network.

### Staleness

- Store `options` and `key` (format version, MSAGL version, graph, options; hash before
  label sizing for Node/browser parity).
- `precomputed` alone → unchecked. Add `graph` → check `isStale(layout, graph)`.
  Stale → `onStale`, "precomputed layout is stale", worker rebuild with stored options.
- CI: `--check` recomputes key only. Missing/stale → exit 1. Stored options unless overridden.
- API: `graphKey(graph, opts)`, `isStale(layout, graph, opts?)`, `resolve({ graph, layout, precomputed, src }, opts)`, `load(url, opts)` (packed/JSON layout used as is; anything else laid out in the worker), `fetchLayout(url)`, `decodeLayout(bytes | text)` (detects packed by magic), `encodeLayout(layout, { precision })`.

### Using Cracktro's MSAGL build

- `node <skill-dir>/scaffold.mjs --with graph` copies the pinned engine into the deck.
- `graph/layout.mjs` and `graph/tour.mjs` use the same vendored MSAGL as the worker.
- Do not install or supply a separate `@msagl/core` for a deck: its layouts could go stale or differ from the worker's.

## Upgrading MSAGL

Cracktro maintainers only:

1. Match `MSAGL_VERSION` in `graph/vendor.mjs` and `engine/graph.js`.
   Update vendor `ESBUILD_VERSION` or `PINNED` transitives if needed.
2. `node graph/vendor.mjs` → isolated rebuild of `engine/msagl.js` and `engine/msagl-LICENSE.txt`.
3. Verify byte equality: `node graph/vendor.mjs --check`. Update `build/ontology.js`
   `ontologyPin` with reviewed version and SHA-256 of complete LF-normalized `engine/msagl.js`
   (checked offline at publication).
4. All keys change. Refresh starter layout/tour: `node graph/gh-aw-go.mjs`.
   Run `node graph/flow.mjs`. Geometry changed → replace `L` in `starter/deck/feature-diagram.js`
   with `node graph/diagram.mjs graph/feature-diagram.json --emit layout` output.
5. Run `node --test graph/*.test.mjs`. Existing decks: regenerate layouts, then tours.
   `--check` only reports staleness.
