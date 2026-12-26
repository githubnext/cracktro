---
keywords: CracktroDiagram, technical diagrams, architecture diagram, workflow diagram, data flow, state machine, sequence diagram, timeline, execution waterfall, swimlanes
---

# Technical diagrams

**Choose a question before a layout.** Prefer the semantic builders over handwritten
SVG, arrows, coordinates or timers. Keep the source outside the shipped deck;
compile once in Node. Ship the resulting JSON and optional `diagram.js`, not a
solver. For existing artwork see [fixed routing](diagram-fixed.md); for a large
explorable network use the [graph viewer](graph.md).

| Audience question | Builder | What to show |
|---|---|---|
| Who can reach or change what? | `diagram.architecture` | One primary request, dependencies and nested trust boundaries |
| Who decides what happens next? | `diagram.workflow` | Operations, parallel work, approval gates, guarded branches and lanes |
| What happens to a record? | `diagram.dataFlow` | Source, transformations, store, consumer and trust crossings |
| Which outcomes can an object reach? | `diagram.lifecycle` | States, guards, retry loops, cancellation and terminal outcomes |
| What contains or owns this? | `diagram.tree` | One root and one parent per child |
| Who spoke next? | `diagram.sequence` | Participants and ordered exchanges; vertical distance is **not** time |
| When did events coincide? | `diagram.timeline` | Recorded points, milestones or intervals by source track |
| Where did elapsed time go? | `diagram.waterfall` | Concurrent or nested execution spans; not the additive financial waterfall in [charts](data-stories.md) |

## Author and check

Run from the skill directory. See [family recipes](diagram/recipes.md) for the
compact v1 schema, eight runnable builders and step vocabulary. As JSON:

```json
{
  "version": 1, "family": "architecture", "title": "Only the API reads the cache",
  "nodes": [{"id":"api","role":"service","label":"API"},{"id":"cache","role":"cache","label":"Cache"}],
  "edges": [{"id":"read","from":"api","to":"cache","label":"read","primary":true}],
  "steps": [{"focus":"api"},{"trace":"read","highlight":"cache"}]
}
```

```sh
node diagram/cli.mjs schema architecture --out architecture.schema.json
node diagram/cli.mjs validate request.json --strict
node diagram/cli.mjs inspect request.json
node diagram/cli.mjs compile request.json --strict --out request.scene.json
```

`schema FAMILY` emits JSON Schema for editor completion or agent generation;
`validate` additionally checks references, semantics and layout. `inspect` adds `scene` (pages, marks, primitive
geometry, semantic IDs, absolute poses). Diagnostics have `severity`, `code`,
`path`, `message`, `repair`. Errors and strict warnings exit nonzero and do not
replace output. Without `--out`, successful compilation emits **only** the scene
on stdout; diagnostics use stderr. In Node use `inspect(spec)` for repairs or
`compile(spec)` / `diagram.<family>(options)` for a scene. The builder supplies
version, family and a fallback title; always write the audience-facing claim.

## Mount in a slide

Scaffold with `--with diagram` or let the scaffold detect `CracktroDiagram`
in deck code. Load `diagram.js` after `runtime.js`. Pass reviewed JSON data
as `scene`. Serve over HTTP(S) for the animation worker. Do not load code
or URLs from diagram data.

```js
function diagramSlide(scene) {
  const { h } = CracktroDeck;
  const player = CracktroDiagram.create(scene);
  return {
    group: "architecture", ...player.hooks,
    el: h("section", { class: "slide" }, h("h2", {}, scene.title),
      h("div", { style: { height: "720px" } }, player.el))
  };
}
```

Return that object from `build`. The player uses the deck's animation graph,
`StepRise` and lifecycle, not a clock of its own. `seek(index, fraction = 1)`
samples an absolute step starting at 0. `cancel()` settles and ignores frames
until `hooks.enter(direction)`. Reduced motion skips interpolation. `hooks.still()`
settles the last pose. `exportSvg()` serializes the current settled page without
active evidence controls; seek each page you need. Supply a reading equivalent
from the same records for nonvisual readers.

For a tour pass `[architectureScene, workflowScene]` and update the heading
and caption via `onStep(scene, pose, index)`. Matching card IDs move between
layouts.

## Drive appearance and layout from the animation graph

`graph.diagram` is a native [animation graph](animation-graph.md) output.
Choose **one** driver: spread the player hooks above for presenter steps, or
return your own `graph` with `{diagram: {host, scene}, signals}`. Use an array
of outputs for multiple views, one distinct host per view inside the slide.
Pass `{host: player.el}` instead when you already created the SVG for custom
decoration or export. No `tick`, `render`, CSS animation or second clock.
See the [paired layout recipe](diagram/recipes.md#signal-driven-layout).

| Bind on the source spec | Graph value |
|---|---|
| `bind: {progress:"--story"}` | 0–1 through all steps, including sequence messages and pages. Use the same binding across a tour. Without it, supply presenter steps for progressive scenes. |
| `bind: {layout:"--move"}` with `alternate:{direction:"TB"}` | 0–1 between two MSAGL solutions for a graph family. Alternate options override `options`. Cards, labels, icons, groups, connectors and arrowheads interpolate by semantic ID. |
| `bind: {cursor:"--elapsed"}` | Time in the timeline or waterfall's own units, hidden outside its crop. |
| `bind: {opacity:"--show", emphasis:"--focus"}` on a mark | 0–1 visibility and emphasis. Hidden endpoints also hide their links. |
| `bind: {trace:"--draw"}` on an edge, message or span | 0–1 of the routed path or bar. |

Signal names in `graph.signals` omit `--`; bindings include it. Missing or
nonfinite channels are errors. Use `inspectGraph()` and `controlGraph("seek",
ms)` to check intermediate frames as well as both endpoints: the compiler
checks the two layouts, not every in-between crossing. Change the direction,
spacing or reveal order if marks collide during the move. Use `stillMs` to
choose the graph sample for export and reduced motion (finite cues default to
their end). For direct transport outside a slide use `player.sample(frame)`
with an applied `SlideFrame`, or `cursorAt(time)` for a standalone time axis.

The default palette follows the deck light/dark treatment, accent and type
tokens. Override `--diagram-paper`, `--diagram-ink`, `--diagram-accent` as a
contrasting set or pass `{skin:"light"}` / `{skin:"dark"}`. Keep role labels,
dash patterns and arrowheads. Evidence triggers support Tab, Enter and Escape.
For custom artwork use reviewed `decorate(group, mark)` at creation; add DOM
with `CracktroDeck.s`, never text-as-markup. For fixed graph layouts supply
`placement:"fixed"` and top-left `x,y` on **every** node, optional `w,h`;
no containers. Standard layouts need none.

## Extract, compose, repair

1. **Repo:** inspect entry points, callers, actual permissions and manifests.
   A dependency is not a runtime call. **Specification:** extract preconditions,
   branches, timeouts and negative outcomes. **Paper:** map named stages to
   operations; cite the figure or section and separate the author's claim from
   your interpretation. **Trace:** retain the recording and line; see below.
2. Name each entity once. Reuse IDs across views, not display names or rank
   numbers. Back claims with `evidence: {key: excerpt}` at the root and
   `evidence:"key"` on a mark. Use the existing `CracktroDeck.Evidence`
   format (see [gallery](diagram/gallery.mjs) for a pinned workflow excerpt).
   A plain `source` is provenance, not an evidence button.
3. Fit one question into a 1680 x 720 plot on a 1920 x 1080 stage. Aim for
   3–8 cards, 2–4 lanes, 3–5 participants, 4–7 messages per beat or 4–8 spans.
   Start with the whole system, isolate the trust boundary, trace the exception,
   then compare the outcome. Put explanations in descriptions, not in nodes.
4. Read `diagnostics` after **each** compile. Fix IDs, missing guards, reversed
   bounds and unsupported relationships at source. For obstruction or ambiguous
   paths, change direction, reorder participants, increase `layerSep` / `nodeSep`
   or try `routing:"bundled"`. Split before reducing type. Warnings begin below
   18 projected px or above 14 cards, 20 wires or 42 labels. For dense times,
   crop via `domain` or select fewer records. Rerun `--strict`; don't suppress it.
5. The compiler estimates text and tests route segments, not browser glyphs.
   Playtest at stage size in both schemes, reverse and replay, open evidence
   from the keyboard, inspect reduced motion and check the settled export.

## Recordings

Start with a **sanitized** [UAS recording](uas-explorer-data.md). Produce one
view per question; a timeline needs only recorded instants, a waterfall needs
both endpoints, a sequence needs exchanges. Never silently replace a missing
timestamp, span or relationship. Keep synthetic recordings labeled.

```sh
node diagram/cli.mjs inspect run.jsonl --uas timeline
node diagram/cli.mjs compile run.jsonl --uas waterfall --out run.scene.json
```

```js
import { fromUAS } from "./diagram/uas.mjs";
import { compile } from "./diagram/index.mjs";
const scene = compile(fromUAS(recording, "sequence", {
  select: e => e.t <= 30000, title: "First 30 seconds of tool calls"
}));
```

`recording` can be JSONL, parsed events, `CracktroUAS.build()` output or a
local Explorer engine. Filter **before** projection. Replay milliseconds drive
the axis. `source` retains recording index, line, event index, type, epoch ms
and replay ms. Anchored and clamped outlier times are excluded. Session and
subagent boundaries, explicit waits, paired tool/MCP calls and inferences with
recorded start **and** end can become spans. A duration alone is not an endpoint.
Retries, firewall decisions, failures and unpaired inference events remain
timeline facts. RPC queue order, simultaneous activity and silence do not
establish replies, causality or waiting. No critical path is inferred.

For the **same recording, order and alignment**, register
`CracktroUASExplorer.register(CracktroDiagram.explorerView("handoffs", scene))`
before mounting the Explorer. Use an unmodified adapter sequence with its
automatic message steps. The view follows replay and links marks to the
inspector (span start event); it shows the authored selection, not a live
re-query. For a separate temporal panel, `const stop = player.follow(explorer)`
connects the cursor; call `stop()` on leave.

## Gallery and design

Run `node diagram/gallery.mjs`, serve the skill directory locally
(`python3 -m http.server 8000 --bind 127.0.0.1`) and open
`http://127.0.0.1:8000/diagram/examples/` with `?theme=dark` or `?theme=light`.
The gallery follows a daily GitHub Agentic Workflow from read-only access
to one draft PR, then revisits the decision in a two-view tour. The last
slide drives a workflow relayout, branch reveal and timeline cursor from one
graph. The timing examples are illustrative. `node --test diagram/diagram.test.mjs`
reports layout times and optional player bytes. `DIAGRAM_SHOTS=./shots node
--test diagram/diagram.browser.test.mjs` captures both schemes in Chrome.

Design inspiration: [Archify](https://github.com/tt-a1i/archify)
([agent instructions](https://github.com/tt-a1i/archify/blob/main/archify/SKILL.md),
[schemas](https://github.com/tt-a1i/archify/tree/main/archify/schemas) and
[examples](https://github.com/tt-a1i/archify/tree/main/archify/examples),
Apache-2.0). We adopted the idea of choosing a family before authoring,
checking semantics before rendering, then inspecting the actual picture.
The architecture comparison favored clear trust boundaries, the sequence
comparison numbered exchanges and distinct returns, and the waterfall a
shared axis rather than additive bars. No Archify code, assets or schemas
are bundled. This is not a Mermaid or PlantUML importer. Rather than adding
ELK or a second viewer, the graph families reuse Cracktro's existing
[MSAGL](https://github.com/microsoft/msagljs) routing, recursively reserving
space for nested groups before routing leaf boxes. Sequence columns and
temporal rows have different constraints; the latter reuse Explorer scales
and interval packing. All families share one compiled scene and one player.
