# Engine replacement status

**Revised scope: per-slide migration, with legacy and graph slides in the same deck.**
The [original inventory](recon.md) and [60-frame reference](../../artifacts/baseline/baseline.json)
cover the starter intro and its exit, not the other authored slides. Capture
times are approximate. The per-slide choice supersedes the original
single-renderer cutover requirement.

This report records the original port and measurements. For an existing deck,
use the [animation graph v2 migration](../../skills/cracktro/animation-graph-v2.md)
and [upgrade playbook](UPGRADING.md#playbook-upgrade-an-existing-tutorial-deck)
to compare a fresh scaffold without replacing authored content.

## Available now

Phases 1-4 added the shared protocol, UI applier, worker graph evaluator and
track sampler under `skills/cracktro/engine/`. Today `graphDocuments`
in `animation.js` compiles a slide's `graph` into data. The runtime drives
host CSS variables without a host animation callback. See the
[graph API](../../skills/cracktro/mechanics-lifecycle.md#worker-graph-loop).
Scaffolding copies the module tree. These are source-file ES modules, not
scripts constructed from deck data. No new dependencies were added.

Phase 5 includes automatic graph, track and operator version checks and a
pure migration pipeline. Current schemas: graph v2, tracks v1.

### Phase 5: tutorial title

The title kicker and three cumulative row entrances now use `StepRise`
and numeric CSS variables. The graph samples the kicker from slide entry
and each reveal from its presenter input, without imposing a timed slide
order. The [source data](../../skills/cracktro/starter/intro.json) was
extracted from the two original scripts, including theme and music.
`engine:migrate` produces the [documents and report](../../skills/cracktro/starter/content/)
used by new scaffolds. `engine:validate` is available early to check the
output. Conversion is data-only, not a JavaScript-to-graph compiler.

The per-slide boundary matters: first-paint loader, stage glows and grid,
navigation pips, group push and generated Features header remain shared
host effects. Markdown, captions, narration, copy, live stars and ARIA
remain on their existing paths. This is not removal of the shared deck
renderer. File previews and initially reduced-motion titles use static
reveals without trying to start an inaccessible worker.

The [60 paired samples](../../artifacts/parity/intro/parity.json) use the
Phase 0 inputs, viewport and dark scheme, but HTTP instead of `file:`.
Each record gives actual capture midpoints and the percentage of pixels
differing by more than 32 in any RGB channel. All five final states were
within 0.026%; the largest differences during Install, Generate and Present
were 0.232%, 0.463% and 0.026%. The loader and Features push were less
precise (up to 3.508% and 5.105% respectively). The old timeline isn't
seekable; this is visual evidence, not pixel identity or a deterministic
comparison of shared transitions.

The [graph compiler](../../skills/cracktro/animation-graph.md) accepts
signals, native operators and tracks in one declaration.
A configured slide uses a private worker and may retain
`tick(t, frame)` for UI work. Each ordinary visit resets local time; leaving releases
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

## Tutorial migration and value

**Keep graphs opt-in.** Their advantage here is reproducible timing and
shared authoring, not speed. The HTTP tutorial with motion enabled uses
one shared cue declaration for 31 slide heading entrances. It samples the
original 100 ms delay and 900 ms cubic Bezier into 65 keys. A separate
`design-a-theme` graph drives five glow previews from one cosine; this
approximates the old alternating ease-in-out, not an exact easing match.
The live skin label still uses `tick`. With motion off at startup, headings
stay native; file previews use native headings and a static glow.

The remaining content is mixed by design. Generated band
headers, shader painting, interactive simulations, crew physics, live DOM
queries and lazy builds do not become deterministic by moving just their
clock. The [operators](../../skills/cracktro/engine/operators/index.js) include
`Host`, `StepRise`, `Layer` and `PointCloud`. The worker samples
tracks and expressions; it does not offload the callback, style resolution,
layout or painting. A full graph adds little over shorthand for one binding.

### Slide review after the timing comparison

Of the 48 authored tutorial modules, two more had finite, coordinated
entrances that could reuse an existing heading worker. `citation-research`
now settles after the last of five cues at 2,650 ms. `feature-data-story`
settles after eight staggered bars at 1,035 ms; the guide, median and
outlier still advance manually. Neither change adds another worker.
The timing comparison below predates these two content migrations.

Keep `feature-stage` and the kiosk demo on their step-triggered timelines:
starting a 4.5-second packet loop on entry would spend its loop budget
before the presenter reaches the relevant step. `show-evidence` must
pause and resume at a particular frame. Simple decorative path pulses
and wire dashes do not justify continuous inherited style updates.

### Animation graph examples

The two subsequent Features slides bring the starter to 50 authored modules.
The radar maps two tracks and two expressions to a single `Host`.
[The orbital loom](../../skills/cracktro/starter/deck/feature-orbital-loom.js)
uses seven operators: four `PointCloud` strands, a `Layer` grouping them,
a score `Host` and a host `Layer`. One sample drives all 544 points, the
phase marker, node emphasis and the six pulses on routes computed by MSAGL
at authoring time. The 5 s still shows the trefoil. Direct-file playback
uses a static SVG illustration, not a worker.

This introduces `Layer` for composition without implementing the rest of
Phase 6. The loom now uses four worker-owned canvases and four shared
values. Browsers without canvas transfer use 1,632 additional point slots.
The original shadowed DOM points measured 16.2 fps at 1080p in headless
Chrome. Removing the shadows reached 58 fps but kept the main thread 86%
busy. Worker canvases reached 60 fps at 25% busy in the same short guard
run. These are local measurements, not a Phase 9 sign-off.

### Chrome comparison

Headless Chrome 159, loopback HTTP, 960x540, dark, motion on. Open each
slide by hash on a fresh page, alternating original/graph/graph/original.
Use the same refreshed engine and substitute the starter sources from
`f4777c3` for the original. The ranges below are **total main-thread ms**
from CDP `Performance.getMetrics` deltas over about 1.5 seconds from
active slide detection, two observations per variant, not per-frame costs.

| Slide | Script, original → graph | Style recalculation | Layout |
| --- | --- | --- | --- |
| `feature-data-story` | 12–14 → 30–45 | 8 → 33–40 | 8–10 → 8–10 |
| `design-a-theme` | 17–18 → 29–33 | 14–18 → 95–100 | 11–12 → 10–11 |

The first inline graph value was observed after 96–120 ms, including
module loading, worker startup, frame scheduling and locator polling.
Updating an inherited variable can cost more than native CSS animation.
These short samples do not isolate applier time or establish the 2 ms
budget. Keep simple decorative effects in CSS unless seeking or export
matters. Prefer graphs for coordinated tracks with meaningful intermediate
states, and measure again before expanding their use.

The [paired captures](../../artifacts/parity/) show byte-identical settled
data-story frames and visually similar theme previews. Scaffold refresh preserves user-owned
slides; it does not translate arbitrary callbacks. Phases 6–9 remain open.

The mixed-slide tests passed on both transports. The wider Chromium smoke
suite hit its 90-second timeout. With a longer outer timeout, the same
five cases failed with both the new runtime and the runtime from `f4777c3`:
slide-map reordering, backward band agenda navigation, two WebMCP cases
and browser print. The tutorial cases passed in both runs.
