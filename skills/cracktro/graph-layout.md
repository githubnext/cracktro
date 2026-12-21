# Graph layout: choosing, precomputing, upgrading MSAGL

Part of [graph.md](graph.md). Shared rules live there.

## Choosing layout and routing

Pick the best-looking combination, not the cheapest; precompute so cost never forces an uglier choice. Applies to every MSAGL entry point (`graph/layout.mjs`, `graph/diagram.mjs`, `CracktroGraph.layout()`):

1. **Layout: `layered` (Sugiyama)** for anything with direction or hierarchy (dependencies, call graphs, pipelines, request paths, ownership/org trees, state machines). `force` only for genuinely undirected networks; `mds` only when layered cannot finish.
2. **Routing: always pass `routing: "bundled"` explicitly**, any layout, any size. Precompute with `simplify: 2` for thousands of edges. If the bundler reports unrouted edges, fix spacing (`nodeSep` / `layerSep`, `edgePadding` / `edgeSeparation`); do not turn bundling off.
3. **`rectilinear` only for orthogonal scenarios**: circuit, wiring, rack or hardware schematics; swimlane, BPMN or flowchart process diagrams; UML class/component boxes; grid-aligned panels. Check the preview for jogs beside nodes.
4. **Unbundled curves (`sugiyama`, `spline`)** only as a fallback when bundling fails after spacing fixes.
5. **`straight` last**: only when nothing else finishes and precomputing is impossible (graph built live), or for debugging. Never ship straight when a precomputed bundled layout is possible.

`auto` does not always bundle (layered → `sugiyama`, large → `straight`), hence rule 2.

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

- Other case-insensitive MSAGL `EdgeRoutingMode` names (e.g. `sleeve`) pass through if present in the MSAGL namespace; an enum entry does not guarantee the build implements it — inspect output and diagnostics.
- `sugiyama` = MSAGL layered splines following the layers. `spline` = general obstacle-avoiding router; on a layered layout it draws mostly straight shortest paths.
- Bundling costs ~3× splines (2 s for 800 nodes + edges; 30 s for 1,000 nodes / 1,600 edges) — affordable offline.

## Massive graphs

1. Precompute. Offline bundling is affordable: gh-aw's 11,120 edges bundle in about 8 minutes. Pass `simplify: 2` (`--simplify 2`); dense bundles otherwise carry thousands of points per edge.
2. Only for live layout too large for bundling/splines: `routing: "straight"` with short or no labels (WebGL culls labels anyway).
3. Tell the story with `focus` steps or a tour: overview shows shape, each step zooms to a neighborhood.
4. Color by `group`, ≤ 8 groups.
5. Add traits beyond color: an Octicon `icon` per node role assigned by rules (for code, by file path; [lsp.md](lsp.md#build-a-code-graph)), leaving about half the nodes plain. Choose colors and icons before precomputing — both are in the layout key.

## Precomputed layouts

Precompute by default: the slide fetches one file and draws it — no worker, no `msagl.js`, no wait, identical between rehearsal and stage. Required for `file://` decks (no worker).

```sh
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.cgl --direction LR
node <skill-dir>/graph/layout.mjs graphs/deps.json --out <deck>/assets/graphs/deps.layout.cgl --check   # CI
node <skill-dir>/graph/layout.mjs old.layout.json --out <deck>/assets/graphs/deps.layout.cgl            # re-encode, no re-layout
```

- Format follows `--out` extension (`.cgl` packed, else JSON) or `--format packed|json`. Packed ≈ ¼ of JSON and the WebGL viewer builds geometry from it directly.
- `--precision <units>`: default `0.01` (lossless); `0.1` is ~13% smaller, still sub-pixel at normal zoom.
- **Size budget:** start at ≤ 1 MB uncompressed per `.cgl` (a budget, not a format limit); also budget total deck assets and measure transfer and first-frame time on the target device/network. Dense routes can dominate at modest node counts. Over budget: sample story-relevant nodes/edges or show representative subgraphs, simplify routes, or coarsen precision; verify the result stays faithful and legible. `graph/bench.mjs` measures fetch, decode, viewer build and first frame in Chrome.

### Staleness

- Every layout records `key` (hash of format version, MSAGL version, graph and options) and its `options`.
- `precomputed` alone: used as is. `precomputed` **and** `graph`: used while `isStale(layout, graph)` is false; otherwise the slide warns (`onStale`), shows "precomputed layout is stale" and re-lays out in the worker with the precomputed options.
- `--check` recomputes only the key, exits 1 when missing or stale, reuses stored options unless overridden. Run it in CI.
- The key is computed before label sizing, so a Node layout matches the browser (which measures text with a canvas).
- API: `graphKey(graph, opts)`, `isStale(layout, graph, opts?)`, `resolve({ graph, layout, precomputed, src }, opts)`, `load(url, opts)` (packed/JSON layout used as is; anything else laid out in the worker), `fetchLayout(url)`, `decodeLayout(bytes | text)` (detects packed by magic), `encodeLayout(layout, { precision })`.

### Using Cracktro's MSAGL build

- `node <skill-dir>/scaffold.mjs --with graph` copies the pinned engine into the deck.
- `graph/layout.mjs` and `graph/tour.mjs` use the same vendored MSAGL as the worker.
- Do not install or supply a separate `@msagl/core` for a deck: its layouts could go stale or differ from the worker's.

## Upgrading MSAGL

Cracktro maintainers only:

1. Verify the release is at least 72 hours old (`npm view @msagl/core time --json`). Change `MSAGL_VERSION` (and when needed `ESBUILD_VERSION` or `PINNED` transitive versions) in `graph/vendor.mjs`, and `MSAGL_VERSION` in `engine/graph.js` to match.
2. `node graph/vendor.mjs` rebuilds `engine/msagl.js` and `engine/msagl-LICENSE.txt` in a temp dir; it never touches repository dependencies.
3. `node graph/vendor.mjs --check` confirms a byte-identical rebuild. Update `ontologyPin` in `build/ontology.js` with the reviewed version, registry publication time and SHA-256 of the complete LF-normalized `engine/msagl.js`. Ontology publication checks this pin and cooldown offline.
4. A new MSAGL version changes every layout and tour key. Run `node graph/gh-aw-go.mjs` to refresh both starter assets. Run `node graph/flow.mjs` and replace `L` in `starter/deck/feature-diagram.js` with the output of `node graph/diagram.mjs graph/feature-diagram.json --emit layout` if the geometry changed.
5. `node --test graph/*.test.mjs` checks pins, licenses, layouts, tours and viewers. For existing decks, regenerate precomputed layouts and then their tours; `--check` only reports staleness.
