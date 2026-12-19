# UAS explorer: slides, stories, controls and views

Router and shared rules: [uas-explorer.md](uas-explorer.md).

## Putting the explorer on a slide

- Load `sim.js`, `uas.js`, `uas-explorer.js`, `uas-modules.js` in that order after `runtime.js` (lazily on first entry, as `starter/deck/feature-uas-explorer.js` does).
- The scaffold copies them into a deck that references them (or `--with uas`); `assets/uas/synthetic-fan-out.jsonl` is copied only to a deck still loading it by that path.

```js
const X = window.CracktroUASExplorer;
CracktroDeck.slide(X.slide({
  id: "uas-fan-out", title: "Inside one multi-agent run",
  sources: ["assets/uas/synthetic-fan-out.jsonl"],   // relative to `base` (default: the page)
  names: ["synthetic fan-out"],
  initial: { mode: "branches", tracks: ["sessions", "inference", "cost"] },
  story: STORY,
  notes: "…",
}));
```

| Option | Meaning |
|---|---|
| `sources` | One or more JSONL URLs; several are aligned by `align: "absolute"` (default, wall-clock offsets) or `"start"` (all at zero) |
| `model` | Absolute URL of `engine/uas.js`; defaults to where that script loaded from |
| `base` | Base URL for `sources` |
| `embed: true` | Return a `div`, not a `section`, to nest in another slide (the runtime hides non-active `.slide` elements) |
| `link` | `&uas=` value restored on first entry. The deck rewrites the hash to `#<slide id>` on open, so a lazily loaded slide must capture `&uas=` from `location.hash` when its script first runs and pass it here |
| `controls` | Built-in controls to show; see [Hiding built-in controls](#hiding-built-in-controls) |
| `group`, `notes`, `reading`, `header`, `className` | Passed through to the slide |

- The returned slide exposes `explorer` and `ui`. A story of *n* steps consumes *n − 1* presses of → before the deck advances.
- Tests or non-slide pages: `X.create(el, { engine: X.localEngine(CracktroUAS, recordings, { clock: "manual" }) })`. `localEngine` runs queries on the main thread; tests and small traces only.

## Story configuration

A story is an array of partial explorer states applied in order; each step changes only what it names and reuses the same engine.

| Field | Meaning |
|---|---|
| `mode` | Main view: `timeline`, `chat`, `branches`, `models`, `context`, `mcp`, `economics`, `security` (or any registered view) |
| `split` | Second view side by side, sharing selection and time |
| `tracks` | Timeline tracks in order: id or `{ id, weight, expanded, on }` |
| `layout` | Branches layout: `git`, `swimlane`, `tree`, `spacetime`, `flame` |
| `session` | Focus a session and descendants: id, `{ label }`, `{ kind, index }`, or `null` for all |
| `compare` | Sessions side by side in context and economics (same selectors) |
| `collapse` | Session ids whose branches start collapsed |
| `filter` | `{ cat, model, tool, text }`; each applies only where the field exists (`cat` → events; `model` → calls, tools; `tool` → tools, RPC) |
| `highlight` | Item refs to emphasise, e.g. `"call:12"` |
| `select` | Ref, or symbolic `{ from, sort, desc, where }` resolved in the worker (e.g. costliest call) |
| `time` | Playhead ms, `"end"`, or `"select"` (jump to selection) |
| `range` | Visible window `[from, to]` ms; sets the semantic zoom level |
| `speed`, `play` | Playback multiplier; start playing |
| `dims` | Dimensions to emphasise, e.g. `["cache", "reasoning"]` |
| `caption` | One sentence above the explorer, read by `describe()` |
| `controls` | Controls for this step only; not navigation state |

Write each caption as the claim the step proves:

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

Pass `controls` to `X.slide()`/`X.create()`; a step's `controls` applies on top for that step only. Every group is visible unless set to `false`.

| Group | Controls |
|---|---|
| `caption` | Story caption |
| `modes` | View tabs |
| `split` | Side-by-side view picker |
| `session` | Session picker and go-to-parent |
| `search` | Event search |
| `filters` | Category, model, tool filters |
| `zoom` | Zoom in/out, fit |
| `tracks` | Tracks button and panel |
| `story` | Return to story button |
| `link` | Copy deep link |
| `fullscreen` | Full-screen button |
| `inspector` | Details panel on selection |
| `playback` | Reset, step back, play/pause, step forward |
| `scrubber` | Time slider |
| `speed` | Speed picker |
| `summary` | Text summary under the transport bar |

- Aliases: `toolbar` = `modes` through `fullscreen`; `transport` = `playback`, `scrubber`, `speed`, `summary`; `all` = every group.
- Aliases apply first within one object: `{ toolbar: false, modes: true }` keeps only view tabs.
- Separators collapse with their groups; empty rows disappear. The side panel opens only with a selection to inspect (and `inspector` shown) or the Tracks panel open.

```js
X.slide({ id: "uas-clean", sources, story: STORY, controls: { toolbar: false, modes: true, speed: false } });
// a step that shows only the visualization and its caption
{ mode: "economics", caption: "Where the money went.", controls: { all: false, caption: true } }
```

- Hiding is presentational: not in navigation state or deep links; shortcuts, story steps, `f` and `r` still work.
- Change at run time with `slide.ui.controls({ … })`. Unknown group names warn once.
- **Return to story:** any audience mouse/keyboard change marks the explorer dirty and shows "Return to story" (`r`), which restores the current step exactly. `explorer.set(patch, { source: "story" })` does not mark it dirty.

## Views and tracks

| View | Representations | Best for |
|---|---|---|
| `timeline` | Composable tracks on one time axis, brush to zoom | Correlating dimensions over time |
| `chat` | Whole trace as one conversation: agents left; prompts, tools, controls right; a centre git graph gives each agent a lane that forks on join and merges when done. Bubbles state sizes, durations, outcomes once; the opposite column repeats each message as an unlabelled shape. Follows the playhead | Narrating a run end to end |
| `branches` | Git graph, swimlanes, call tree (exclusive/inclusive), space-time diagram, flame chart | Delegation, concurrency, per-branch cost |
| `models` | Per-model token stacks, session × model matrix, routing/transition log, latency scatter | Which models ran, and why |
| `context` | Occupancy vs window, composition blocks, compaction/reset markers, parent/child comparison | Context pressure |
| `mcp` | Treemap of definition/argument/result footprint per server and tool, call lists | MCP overhead, large payloads |
| `economics` | Cumulative cost, cost by session/model/call, cache use | Where cost accumulated |
| `security` | Firewall decisions, blocked hosts, guards, policies, safe outputs, audit checkpoints | Where controls intervened |

- Tracks: `sessions`, `turns`, `inference`, `routing`, `context`, `tokens`, `cost`, `mcp`, `payloads`, `network`, `security`, `safeOutputs`, `errors`, `provenance`. Each shows significant events individually (flagged calls, denials, failures) and bins the rest; toggle, reorder, expand or weight them in the Tracks menu or a story.
- Choose views by question: narrate → `chat` from the start; delegation/concurrency → `branches` (git); cost → `economics`, then `branches` `tree` for exclusive/inclusive; context → `context` with `compare` parent and child; tool overhead → `mcp`; controls → `security`.
- Correlate with `timeline` and 2–3 tracks, e.g. `context` + `cost` + `mcp` for a large tool result followed by an expensive call.
