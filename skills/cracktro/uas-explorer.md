# UAS explorer: story-driven replays of recorded agent sessions

The UAS explorer turns a [Unified Agent Session](https://github.com/github/gh-aw) (UAS) recording into an interactive
slide. It shows sessions and subagents, model routing, context pressure, MCP payloads, cost and security
interventions. The explorer **replays** a recording; it never re-runs an agent and never invents telemetry.
For general guidance on trace navigation, evidence, and comparisons between runs, see
[execution traces and time-travel visualizations](trace-exploration.md).

Use it when a talk needs to show *how* an agentic run unfolded. Give each story **one** question to answer, such as
"where did the cost come from?" or "why did context reset?", and let the audience explore the rest. Do not open on a
dashboard that shows every metric at once.

| File | Role |
|---|---|
| `engine/uas.js` (`CracktroUAS`) | Native JSONL parser, index, aggregation queries, `stateAt`, and the replay model for `engine/sim.js` |
| `engine/uas-explorer.js` (`CracktroUASExplorer`) | Module registry, navigation and selection state, story steps, deep links, the mounted UI and `slide()` |
| `engine/uas-modules.js` | Built-in timeline tracks and views; each one is a `register()` call |
| `starter/deck/feature-uas-explorer.js` | The feature-deck slide; a worked example of a five-step story |
| `uas/sanitize.mjs`, `uas/synthetic.mjs` | Sanitizer and credential scan; labelled synthetic fixtures |
| `refresh/uas-recordings.mjs`, [`refresh/uas-recordings.md`](refresh/uas-recordings.md) | Acquisition with `gh aw logs --format jsonl` and the manifest |
| `uas/recordings/` | Sanitized recordings and `manifest.json` (provenance and capability matrix) |

## Architecture

```mermaid
flowchart LR
  JSONL[sanitized .jsonl] -->|fetch in worker| P[parse + index<br>engine/uas.js]
  P --> R[replay model<br>logical clock, seek, step]
  R -->|typed RPC, JSON snapshots| E[Explorer<br>shared state + query cache]
  S[story steps] --> E
  E --> V1[view: branches]
  E --> V2[view: context]
  E --> T[timeline tracks]
```

- **Parsing, indexing and aggregation happen in the worker.** `engine/uas.js` registers itself as a micro-simulator
  model (`cracktro.uas.v1.Replay`, see [simulator.md](simulator.md)). The page receives small state snapshots and the
  results of bounded queries, never the trace.
- **There is one engine and one clock per explorer.** Every view and track reads the same `state.t` and selection.
  Switching views does not reparse the trace: queries are cached in an LRU keyed by request, and story steps reuse the
  same worker.
- **Module code is separate from interpretation.** Modules declare queries (`from`, `where`, `range`, `asOf`, `bins`,
  `groupBy`, `measures`, `items`), and the worker answers them. Modules never see raw events unless they inspect a
  single item.
- **Slide lifecycle comes from `CracktroSim.attach`.** The worker starts on enter. On leave it closes, and its
  computation is cancelled.

## Recordings

Acquire real runs with [`refresh/uas-recordings.md`](refresh/uas-recordings.md). It runs exactly
`printf '%s\n' <ids> | gh aw logs --stdin --format jsonl -r <repo> --artifacts usage -o <dir>` and reads
`run-<id>/usage/aw_session.jsonl`. It sanitizes each trace, refuses to write one that still contains a token-like
string, and merges provenance into `manifest.json`.

**Sanitization guarantees** (`uas/sanitize.mjs`):

- Free text is measured, then removed: prompts, messages, tool arguments and results, reasoning and commit messages.
  `chars`, UTF-8 `bytes` and `lines` stay in `data._redacted`; the text does not.
- Long opaque identifiers become stable hashes.
- `actor`, `login`, `email`, `cwd` and `gitRoot` are dropped.
- The signed checkpoint is dropped, and its digest is kept in the manifest.
- `findSecrets()` must return nothing before a file is written; tests repeat this scan for every published file.

**Manifest fields** for each recording:

- `id`, `file`, `title` and `synthetic`.
- `source`: `tool`, `command`, `repository`, `runId`, `url` and `acquiredAt`.
- `run`: the allow-listed run summary.
- `episode`: how the run relates to other runs (kind, confidence, roots, coverage).
- `schema`: the UAS spec version, format version, and the unknown and native event types seen.
- `sanitizer`: the sanitizer version and its redaction and thinning statistics.
- `sha256`.
- `stats`: event, session, call, tool and intervention counts.
- `capabilities` and `gaps`.

`groups` lists recordings that belong together, such as a passing and a failing run of the same workflow.

| Recording | Kind | Events | Capabilities present | Not present |
|---|---|---|---|---|
| `smoke-copilot-47742106044` | real, success | 1210 | delegation, concurrency, models, routing, inference, cost, context, window, footprint, tools, MCP, tool definitions, large payload, network, blocked, security, safe outputs, retries | nested delegation, model transitions, compaction, reset, long-running, incomplete |
| `smoke-copilot-47812047778` | real, failure | 1174 | same as above | same as above |
| `synthetic-fan-out` | **synthetic** | 211 | every capability, including nested delegation, transitions, compaction, reset, long-running and an incomplete session | — |
| `synthetic-damaged` | **synthetic** | 23 | malformed lines, a newer `formatVersion`, an unknown event type, a truncated tail, an orphan subagent | most telemetry, on purpose |

Synthetic fixtures carry `SYNTHETIC` in their titles and `"synthetic": true` in the manifest. Use them only for
behaviour that no available real run shows, and say so on the slide. Regenerate them with
`node uas/synthetic.mjs` (`fanOut`, `damaged`, `large({ agents, calls })`).

`structure().capabilities` reports the same matrix at runtime. Views whose data is absent show a reason
("Not in this recording: …") instead of an empty chart.

## Putting the explorer on a slide

The simplest form is a full slide. Load `sim.js`, `uas.js`, `uas-explorer.js` and `uas-modules.js` in that order after
`runtime.js`, for example lazily on first entry as `starter/deck/feature-uas-explorer.js` does. The scaffold copies these
files into a deck that references them (or with `--with uas`); the synthetic demo recording
`assets/uas/synthetic-fan-out.jsonl` is copied only to a deck that still loads it by that path.

```js
const X = window.CracktroUASExplorer;
CracktroDeck.slide(X.slide({
  id: "uas-fan-out", title: "Inside one multi-agent run",
  sources: ["assets/uas/synthetic-fan-out.jsonl"],   // relative to `base` (default: the page)
  names: ["synthetic fan-out"],
  initial: { mode: "branches", tracks: ["sessions", "inference", "cost"] },
  story: STORY,                                       // see below
  notes: "…",
}));
```

Options:

- `sources`: one or more JSONL URLs. Several related recordings are aligned: `align: "absolute"` (the default) keeps
  wall-clock offsets, and `"start"` lines the recordings up at zero.
- `model`: the absolute URL of `engine/uas.js`. It defaults to the URL that script was loaded from.
- `base`: the base URL used to resolve `sources`.
- `embed: true`: return a `div` instead of a `section`, to place the explorer inside another slide's layout. The
  runtime hides non-active `.slide` elements.
- `link`: a `&uas=` value to restore on the first entry. The deck rewrites the hash to `#<slide id>` when it opens a
  slide, so a slide that loads the explorer lazily must capture `&uas=` from `location.hash` when its script first
  runs and pass it here.
- `controls`: which built-in controls to show. See [Hiding built-in controls](#hiding-built-in-controls).
- `group`, `notes`, `reading`, `header` and `className` pass through to the slide.

The returned slide object exposes `explorer` and `ui`. A story of *n* steps consumes *n − 1* presses of → before the
deck moves on.

For tests or a non-slide page, use `X.create(el, { engine: X.localEngine(CracktroUAS, recordings, { clock: "manual" }) })`.
`localEngine` runs the same queries on the main thread and is meant for tests and small traces only.

## Story configuration

A story is an array of partial explorer states applied in order. Each step changes only what it names, so a story
moves the same explorer between perspectives without recreating the engine.

| Field | Meaning |
|---|---|
| `mode` | Main view: `timeline`, `chat`, `branches`, `models`, `context`, `mcp`, `economics`, `security` (or any registered view) |
| `split` | A second view side by side, sharing selection and time |
| `tracks` | Timeline tracks in order: an id, or `{ id, weight, expanded, on }` |
| `layout` | Branches layout: `git`, `swimlane`, `tree`, `spacetime` or `flame` |
| `session` | Focus on a session (and its descendants): an id, `{ label }`, `{ kind, index }`, or `null` for all |
| `compare` | Sessions shown side by side in the context and economics views (same selectors) |
| `collapse` | Session ids whose branches start collapsed |
| `filter` | `{ cat, model, tool, text }`; each filter applies only to collections that have that field (`cat` to events; `model` to calls and tools; `tool` to tools and RPC) |
| `highlight` | Item refs to emphasise, such as `"call:12"` |
| `select` | A ref, or a symbolic query `{ from, sort, desc, where }` resolved in the worker (for example the costliest call) |
| `time` | Playhead in ms, `"end"`, or `"select"` to jump to the selected item |
| `range` | The visible window `[from, to]` in ms; this sets the semantic zoom level |
| `speed`, `play` | Playback speed multiplier, and whether to start playing |
| `dims` | Telemetry dimensions a view should emphasise (for example `["cache", "reasoning"]`) |
| `caption` | One sentence shown above the explorer and read by `describe()` |
| `controls` | Built-in controls to show or hide for this step only (see below); not part of navigation state |

Write each caption as the claim the step proves, as in the feature slide:

```js
const STORY = [
  { mode: "branches", layout: "git", time: "end", caption: "Main fans out to three subagents; the researcher delegates once more." },
  { mode: "context", session: { label: "researcher" }, compare: [{ label: "main" }, { label: "researcher" }], caption: "Parent beside child: main compacts and resets." },
  { mode: "mcp", session: null, select: { from: "tools", sort: "result.chars", desc: true }, caption: "One web search returned the largest response." },
  { mode: "economics", select: { from: "calls", sort: "cost.value", desc: true }, caption: "The starred call is the most expensive." },
  { mode: "security", select: null, time: "end", caption: "Where controls intervened." },
];
```

### Hiding built-in controls

By default the explorer shows every built-in control. Pass `controls` to `X.slide()` or `X.create()` to hide the ones a
slide does not need. A story step can also carry `controls`, which applies on top of the slide's setting for that step
only. Every group is visible unless it is set to `false`.

| Group | Controls |
|---|---|
| `caption` | The story caption above the explorer |
| `modes` | View tabs |
| `split` | The side-by-side view picker |
| `session` | Session picker and the go-to-parent button |
| `search` | Event search box |
| `filters` | Category, model and tool filters |
| `zoom` | Zoom in, zoom out and fit |
| `tracks` | The Tracks button and its panel |
| `story` | The Return to story button |
| `link` | Copy deep link |
| `fullscreen` | The full-screen button |
| `inspector` | The details panel that opens when something is selected |
| `playback` | Reset, step back, play/pause and step forward |
| `scrubber` | The time slider |
| `speed` | The playback speed picker |
| `summary` | The text summary under the transport bar |

Three aliases cover several groups:

- `toolbar`: every top-bar group from `modes` through `fullscreen`.
- `transport`: `playback`, `scrubber`, `speed` and `summary`.
- `all`: every group.

Within one object, aliases apply first, so `{ toolbar: false, modes: true }` keeps only the view tabs. Separators
collapse with their groups. An empty bar or transport row disappears. The side panel opens only when there is a
selection to inspect (and `inspector` is shown) or the Tracks panel is open; otherwise the view takes the full width.

```js
X.slide({ id: "uas-clean", sources, story: STORY, controls: { toolbar: false, modes: true, speed: false } });
// a step that shows only the visualization and its caption
{ mode: "economics", caption: "Where the money went.", controls: { all: false, caption: true } }
```

Hiding is presentational only. Controls are not part of the navigation state or deep links, and keyboard shortcuts,
story steps, full screen (`f`) and Return to story (`r`) still work. Change the setting at run time with `slide.ui.controls({ … })`. An
unknown group name logs a warning once.

**Return to story.** Any audience change made with the mouse or keyboard marks the explorer *dirty*. A "Return to
story" button then appears, and the `r` key does the same. Either one restores the current step exactly. Programmatic
`explorer.set(patch, { source: "story" })` does not mark the explorer dirty.

## Views and tracks

Views (`mode`):

| View | Representations | Best for |
|---|---|---|
| `timeline` | Composable tracks on one shared time axis, with a brush to zoom | Correlating dimensions over time |
| `chat` | The whole trace as one scrolling conversation: agents speak on the left, prompts, tools and controls answer on the right, and a git graph in the centre gives each agent its own coloured lane that forks when it joins and merges when it is done. Bubbles state sizes, durations and outcomes once; the opposite column shows the same message as an unlabelled shape (context gauge, token stack, payload bars). Follows the playhead while playing | Narrating a run end to end |
| `branches` | Git graph, swimlanes, call tree with exclusive and inclusive metrics, space-time diagram, flame chart | Delegation, concurrency and per-branch cost |
| `models` | Per-model token stacks, a session × model matrix, a routing and transition log, a latency scatter | Which models ran, and why |
| `context` | Occupancy curve against the window, composition blocks, compaction and reset markers, parent and child comparison | Context pressure |
| `mcp` | Treemap of the definition, argument and result footprint per server and tool, with call lists | MCP overhead and large payloads |
| `economics` | Cumulative cost curve, cost by session, model and call, and cache use | Where the cost accumulated |
| `security` | Firewall decisions, blocked hosts, guards, policies, safe outputs and audit checkpoints, linked to sessions | Where controls intervened |

Tracks (for the timeline, or for a view's own strip): `sessions`, `turns`, `inference`, `routing`, `context`, `tokens`,
`cost`, `mcp`, `payloads`, `network`, `security`, `safeOutputs`, `errors` and `provenance`. Each track queries its own
collection, decides which events are significant (for example flagged calls, denials and failures), and aggregates
the rest into bins. Tracks can be turned on or off, reordered, expanded and given more weight, either in the "Tracks"
menu or from a story.

**Selecting views for a story.** Tie each view to the question it answers:

- The run as a story, message by message: `chat`, played from the start.
- Delegation and concurrency: `branches` (git graph).
- Cost: `economics`, then `branches` in the `tree` layout for exclusive and inclusive figures.
- Context: `context` with `compare` set to the parent and the child.
- Tool overhead: `mcp`.
- Controls: `security`.

Use `timeline` with two or three tracks to correlate dimensions, for example `context` + `cost` + `mcp` to show a
large tool result followed by an expensive call.

## Semantic zoom

The visible span sets the zoom level (`ZOOM`):

| Level | Span | Shows |
|---|---|---|
| `run` | ≥ 15 min | Phases, agent lifetimes, delegation, activity density, cumulative cost |
| `phase` | ≥ 2 min | Turns, call and tool density, context transitions, interventions |
| `turn` | ≥ 10 s | Individual inference calls, tool calls, payload sizes, routing |
| `event` | < 10 s | Individual UAS events, network operations, RPC messages |

Aggregates are **bins computed in the worker** (`bins: { n }`). They are drawn hatched or translucent, and their
tooltips state "aggregated: n items". Individual marks appear only when `detailed(result, ctx)` holds: the result is
not truncated and fits the viewport budget (about one mark per 6 px). An aggregate is always inspectable: its
inspector lists the items it contains. Marks such as busy periods are merged in screen space, so the element count
depends on the viewport width, not the size of the trace.

## Reading context and cost telemetry

Every number carries its provenance, shown as a small badge:

- **recorded**: read from the recording, for example `usage` on `assistant.usage` or the totals in `session.shutdown`.
- **derived**: calculated from recorded values with the pricing in the recording, for example `cost` on each call.
- **estimated**: modelled. The context composition, for example, is split by recorded proportions when only the total
  is measured.
- **unavailable**: not in the recording. It is drawn as a hollow dotted mark and never as zero.

Bytes, characters and tokens are separate units. MCP payloads report `chars` and `bytes` measured before redaction,
and tool definitions report bytes. Token footprints appear only where the recording measures them.

**Comparing parent and child sessions.** Each session has an *exclusive* figure (its own calls) and an *inclusive*
figure (its own plus its descendants, each counted once). Totals add exclusive figures, so a parent's cost is never
added to its children's. A fork edge is drawn only when the recording links the child to the tool call that spawned
it, and a join only when its result integration is recorded. A subagent without that evidence floats without an edge
and explains why in a note.

## Navigation, deep links and accessibility

- The toolbar has the view switcher, a split view, track toggles, a session picker with ↑ Parent, search and
  filters, zoom (−, Fit, +), and play, pause, step, speed and a time slider. Brushing a time axis selects a range.
- The views fill the board: chart heights follow the pane, and the details panel opens beside the view only while
  something is selected (× closes it and clears the selection).
- Full screen (⛶, `f`, or `slide.ui.fullscreen(true)`) moves the explorer into a viewport-sized overlay outside the
  deck's scaled stage, and requests native full screen where allowed. The overlay copies the slide's text colour,
  fonts and nearest opaque background. Escape, the button again or leaving the slide restores the explorer in place
  with its state; `ui.isFullscreen` reports the mode.
- The selection is shared. Selecting the most expensive call in `economics` and then switching to `context` shows the
  context state at that call's time.
- Deep links are stored in the location hash as `&uas=…`. They cover the mode, split, session, comparison, selection,
  filters, tracks, range, time, speed, layout, collapsed branches, highlights, dimensions, the story index and the
  dirty flag. `explorer.link()` and `explorer.restore(link)` give the same encoding programmatically. The slide
  restores a link on entry and rewrites the hash (debounced) while active.
- Keyboard:
  - Marks are a roving-focus group. ←/→ (Home/End) move along a lane, ↑/↓ move between lanes or tree rows, and
    Enter or Space inspects; Shift+Enter also seeks to the item.
  - `[` and `]` switch views, `r` returns to the story, and `f` toggles full screen.
  - Escape leaves full screen first; otherwise it gives the keyboard back to the deck.
- Every view implements `describe()`. Its text goes into a live region and into the slide's `describe()`, so a screen
  reader hears the finding (for example "Costliest subagent: researcher (…)"), not just a list of marks.
- Encodings never rely on colour alone. Models also differ by glyph shape, flagged items are stars, open sessions are
  dashed, and aggregates are hatched.
- Reduced motion (`CracktroDeck.reducedMotion()` or the media query) disables transitions, and playback then jumps
  from step to step.

## Writing a module

Adding a module requires no change to the explorer core or the replay engine: one `register()` call adds it. Every
module must declare:

```js
CracktroUASExplorer.register({
  id: "cache", kind: "view", label: "Cache",           // kind: "view" (mode) or "track" (timeline lane)
  categories: ["inference"],                           // UAS event categories it understands (CracktroUAS.CATEGORIES)
  fields: ["calls.tokens.cacheRead"],                  // telemetry it needs
  representations: ["cached share per session"],
  interactions: ["inspect calls"],
  zoom: { run: "per-session totals", event: "per call" },
  missing: "Sessions without cache telemetry show a dotted outline, not 0%.",
  lifecycle: "stateless: builds nodes; no timers",  // what it holds and how it is released
  available: S => S.capabilities.some(c => c.id === "inference" && c.supported) || "No inference calls recorded.",
  query: ctx => ({ s: { from: "calls", where: ctx.where("calls"), range: ctx.range, groupBy: "session",
    measures: { hit: ["sum", "tokens.cacheRead"], input: ["sum", "tokens.input"] }, items: false } }),
  render(el, data, ctx) {                              // mark inspectable items with data-ref (ctx.itemRef / ctx.ref)
    const { E, fill } = CracktroUASExplorer.dom;
    fill(el, E("p", { "data-ref": ctx.ref("session", "s1") }, `${data.s.total} cached tokens`));
  },
  describe: (data, ctx) => "One sentence describing the finding.",
});
```

`validate(module)` reports the declarations that are missing. A track implements `lane(data, ctx, box)` instead of
`render` and returns an SVG node tree for its box.

Modules build DOM nodes and never parse markup: do not read or write `innerHTML`, `outerHTML` or
`insertAdjacentHTML`; the only allowed `innerHTML` write is `""` to clear an element. `CracktroUASExplorer.dom` provides
the helpers. `E(tag, attrs, ...children)` and `S(tag, attrs, ...children)` describe HTML and SVG elements. Children
may be nodes, strings (inserted as text, so no escaping is needed) or nested arrays. `null`, `false` and `""` are
skipped. An attribute set to `true` is written empty, and one set to `null` or `false` is omitted.
`fill(el, tree)` clears `el` and appends the built tree, and `build(doc, tree)` returns a node or fragment. Queries run in the worker and are cached. Modules must not keep timers or
listeners after `render` returns. The explorer re-renders from shared state and releases the DOM when it detaches,
so a stateless module needs no cleanup. Declare anything it does hold in `lifecycle`.

Views do not re-render when only the playhead moves. To make HTML rows follow playback, give each one `data-at="<ms>"`:
the explorer marks rows after the playhead `uasx-future`, the first of them `uasx-next`, and scrolls the view to keep
the next row visible while playing.

## Testing and debugging

- `node --test uas/` from `skills/cracktro` runs four files:
  - `uas.test.mjs`: the parser, the index, aggregation, replay in a real `nodeWorker`, and recording hygiene.
  - `explorer.test.mjs`: the registry, tracks, deep links, stories, synchronised views, zoom, rendering and cleanup.
  - `bench.test.mjs`: timings for parse, seek, query and render on 1k, 11k and 45k event traces, and main-thread
    responsiveness while the worker parses a 17 MB trace.
  - `explorer.browser.test.mjs`: the mounted UI paints and switches views when `requestAnimationFrame` never fires
    (a hidden page or panel). It needs Chrome and is skipped without it.
- Debugging a story:
  - Call `explorer.state` and `explorer.link()` in the console, and paste a link back with `restore()`.
  - Call `resolveStory(initial, story, { struct })` in Node to check the symbolic `session` and `select` selectors
    without a browser.
  - `explorer.stats` shows engine queries and cache hits.
  - Enable `?debug=cracktro:sim:*` for the worker lifecycle, RPC and snapshots.
- A new recording: run `CracktroUAS.parse(text).diagnostics`. It reports malformed lines (with samples), unknown types,
  the format version, a truncated tail, untimed events and outliers. `structure().capabilities` lists what the
  recording supports.

## Visualization experiments and what was kept

The views below were prototyped against the real smoke runs and the synthetic fan-out. "Kept" means the
representation explained something no other view explained as well.

| Representation | Verdict | Why |
|---|---|---|
| Git-style branch graph | **Kept (default of `branches`)** | Fork points, concurrency, open sessions and per-branch model at a glance; recorded forks only |
| Swimlanes | Kept as a layout | Easier than the git graph for reading busy and idle time per agent |
| Hierarchical call tree | Kept as a layout | The only honest place to read exclusive and inclusive cost side by side |
| Space-time diagram | Kept as a layout | Makes delegation messages and waiting visible; weak with many sessions |
| Flame (icicle) chart | Kept as a layout | Shows latency nesting under sessions; hides concurrency between siblings |
| Composable timeline | **Kept** | Correlates dimensions on one clock; stays readable with 2–4 tracks, not 14 |
| Context occupancy curve with composition blocks | **Kept** | Growth, compaction and reset read immediately; estimates are visibly hatched |
| Treemap of MCP footprint | **Kept** | A single outsized response dominates, which is the point of the story |
| Cumulative cost curve with cost by session | **Kept** | Shows when and where cost accrued, without double counting |
| Sankey (model → session → tool) | Dropped | Implied causal flow that the recording does not establish |
| Calendar or activity heatmap | Folded into track density bins | Added little beyond binned density on the timeline |
| All-metrics dashboard | Rejected | Overloaded; no single claim survived |
