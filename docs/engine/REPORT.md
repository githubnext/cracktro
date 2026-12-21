# Engine replacement status

**Revised scope: per-slide migration, with legacy and graph slides in the same deck.**
The [original inventory](recon.md) and [60-frame reference](../../artifacts/baseline/baseline.json)
cover the starter intro and its exit, not the other authored slides. Capture
times are approximate. The per-slide choice supersedes the original
single-renderer cutover requirement.

## Available now

Phases 1-4 added the shared protocol, UI applier, worker graph evaluator and
track sampler under `skills/cracktro/engine/`. `loopGraph` builds JSON;
`createLoop` mounts the same graph on an existing host and drives its CSS
variables without a host animation callback. See the
[loop API](../../skills/cracktro/mechanics-lifecycle.md#worker-graph-loop).
Scaffolding copies the module tree. These are source-file ES modules, not
scripts constructed from deck data. No new dependencies were added.

Phase 5 includes automatic graph, track and operator version checks and a
pure migration pipeline. Current schemas are v1; fixture versions exercise
upgrades without introducing a fictional production v2.

The [migration helpers](UPGRADING.md) accept a self-contained graph and
score, or convert a slide's millisecond cues and expression bindings to
those documents. A configured slide uses a private worker in place of its
`tick` callback. Each ordinary visit resets local time; leaving releases
the worker and its variables. The mixed browser fixture exercises a legacy
slide and two graph slides that reuse names, including reverse navigation,
reduced motion and an awaited still frame.

The Node suites exercise layouts, patch order, invalid loads, graph snapshots,
seeks, track sampling and migrations. In Chrome 159, the real worker in
`loop.fixture.html` sought to one second, wrote `--progress: 0.5` and
restored `1` on destroy, both over ordinary loopback HTTP and with COOP
`same-origin` and COEP `require-corp`. This is a transport check, **not**
intro parity or a performance measurement.

## Hosting limitation: direct local playback

The [baseline](../../artifacts/baseline/baseline.json) was recorded by opening
`demo/index.html` from disk. The classic runtime explicitly supports this
and the [distribution smoke procedure](../../skills/cracktro/verify/smoke.md)
includes opening an extracted deck via `file:`. On the same Chrome setup:

1. Opening `engine/applier.fixture.html` from disk blocked the external
   module under CORS and mounted zero outputs.
2. A classic external bootstrap bypassed module loading on the page but
   `new Worker` for the engine file still threw `SecurityError`: the worker
   script cannot be accessed from origin `null`.

Serve graph slides over HTTP(S), including for local preview. Direct-file
legacy slides do not load the graph module. A graph slide opened from disk
reports `cracktro:error` rather than switching to a different renderer.

No existing deck is rewritten. The helpers do not translate arbitrary DOM
callbacks, and no full tutorial parity or Phase 6-9 completion is claimed.
