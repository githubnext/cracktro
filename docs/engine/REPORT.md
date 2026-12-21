# Engine replacement status

**Scope: the whole deck. Stopped during Phase 5, before host cutover.**
The [original inventory](recon.md) and [60-frame reference](../../artifacts/baseline/baseline.json)
cover the starter intro and its exit, not the other authored slides. Capture
times are approximate. The scope decision supersedes the original question
about migrating only the title.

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

The Node suites exercise layouts, patch order, invalid loads, graph snapshots,
seeks, track sampling and migrations. In Chrome 159, the real worker in
`loop.fixture.html` sought to one second, wrote `--progress: 0.5` and
restored `1` on destroy, both over ordinary loopback HTTP and with COOP
`same-origin` and COEP `require-corp`. This is a transport check, **not**
intro parity or a performance measurement.

## Blocker: direct local playback

The [baseline](../../artifacts/baseline/baseline.json) was recorded by opening
`demo/index.html` from disk. The classic runtime explicitly supports this
and the [distribution smoke procedure](../../skills/cracktro/verify/smoke.md)
includes opening an extracted deck via `file:`. On the same Chrome setup:

1. Opening `engine/applier.fixture.html` from disk blocked the external
   module under CORS and mounted zero outputs.
2. A classic external bootstrap bypassed module loading on the page but
   `new Worker` for the engine file still threw `SecurityError`: the worker
   script cannot be accessed from origin `null`.

Transfer instead of shared memory does not address worker startup. Requiring
HTTP(S) even for a local presentation would change the distribution contract.
Retaining a main-thread renderer for file previews would violate the requested
single renderer. No browser protections were disabled and no fallback was added.

**Decision needed:** allow HTTP(S)-only playback, including a local server
for extracted decks, or provide a supported worker-capable packaging target.
If HTTP(S) is approved, capture the expanded deck baseline over that origin
before replacing effects. Do not treat a helper as a port of the existing DOM
callbacks: their state, interactions and layout dependencies still need to
be migrated.

The production renderer is unchanged. No effect has been removed, no content
migration or visual parity is claimed, and Phases 6-9 have not started.
