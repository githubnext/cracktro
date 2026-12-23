---
keywords: UAS explorer, module development, architecture, deep links, accessibility, testing
---

# UAS explorer: architecture, modules, navigation and testing

Rules: [uas-explorer.md](uas-explorer.md).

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

- Parse, index and aggregate in worker: `engine/uas.js`, `cracktro.uas.v1.Replay` ([simulator.md](simulator.md)).
  Page gets small snapshots and bounded results, never full trace.
- Share engine, clock, `state.t` and selection across views/tracks. Cache requests by LRU.
  Never reparse on view/step change.
- Modules declare queries (`from`, `where`, `range`, `asOf`, `bins`, `groupBy`, `measures`, `items`); the worker answers. Modules see raw events only when inspecting a single item.
- Lifecycle comes from `CracktroSim.attach`: worker starts on enter; on leave it closes and computation is cancelled.

## Writing a module

Call `register()` once per module; don't edit core or engine:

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

- `validate(module)` reports missing declarations. A track implements `lane(data, ctx, box)` instead of `render` and returns an SVG node tree for its box.
- Never parse markup: no reading or writing `innerHTML`, `outerHTML` or `insertAdjacentHTML`; the only allowed `innerHTML` write is `""` to clear an element.
- Build with `CracktroUASExplorer.dom`: `E(tag, attrs, ...children)` (HTML) and `S(...)` (SVG). Children: nodes, strings (inserted as text), nested arrays; `null`, `false`, `""` skipped. Attribute `true` → empty; `null`/`false` → omitted. `fill(el, tree)` clears and appends; `build(doc, tree)` returns a node or fragment.
- Return from `render` without timers/listeners. Declare retained resources in `lifecycle`.
  Detach releases DOM.
- Playhead moves don't rerender. Set `data-at="<ms>"` on HTML rows.
  Future rows → `uasx-future`; first → `uasx-next` + autoscroll during playback.

## Navigation, deep links and accessibility

- Toolbar: view switcher, split, track toggles, session picker with ↑ Parent, search, filters, zoom (−, Fit, +), play/pause/step/speed, time slider. Brushing a time axis selects a range.
- Views fill the board; the details panel opens only while something is selected (× closes and clears).
- ⛶, `f`, `slide.ui.fullscreen(true)` → viewport overlay outside scaled stage; native where allowed.
  Copy text colour, fonts, nearest opaque background. Escape/button/leave → restore in place
  with state. Check `ui.isFullscreen`.
- Selection is shared across views (costliest call in `economics` → `context` at that call's time).
- Deep links live in the hash as `&uas=…` (mode, split, session, compare, selection, filters, tracks, range, time, speed, layout, collapsed, highlights, dims, story index, dirty flag). `explorer.link()`/`explorer.restore(link)` use the same encoding. The slide restores on entry and rewrites the hash (debounced) while active.
- Keyboard: marks are a roving-focus group; ←/→ (Home/End) along a lane, ↑/↓ between lanes or rows, Enter/Space inspect, Shift+Enter also seeks. `[`/`]` switch views, `r` returns to story, `f` toggles full screen. Escape leaves full screen first, else returns the keyboard to the deck.
- Every view implements `describe()`; its text goes to a live region and the slide's `describe()`, stating the finding (e.g. "Costliest subagent: researcher (…)").
- Never encode by colour alone: models differ by glyph, flagged items are stars, open sessions dashed, aggregates hatched.
- Reduced motion (`CracktroDeck.reducedMotion()` or the media query) disables transitions; playback jumps step to step.

## Testing and debugging

- `node --test uas/` from `skills/cracktro`:
  - `uas.test.mjs`: parser, index, aggregation, replay in a real `nodeWorker`, recording hygiene.
  - `explorer.test.mjs`: registry, tracks, deep links, stories, synchronised views, zoom, rendering, cleanup.
  - `bench.test.mjs`: parse/seek/query/render on 1k, 11k, 45k events; main-thread responsiveness while the worker parses 17 MB.
  - `explorer.browser.test.mjs`: UI paints and switches views when `requestAnimationFrame` never fires (hidden page/panel). Needs Chrome; skipped without it.
- Debug a story: `explorer.state`, `explorer.link()` and `restore()` in the console; `resolveStory(initial, story, { struct })` in Node checks symbolic `session`/`select` without a browser; `explorer.stats` shows queries and cache hits; `?debug=cracktro:sim:*` traces worker lifecycle, RPC and snapshots.
- New recording: see [diagnostics](uas-explorer-data.md#recordings).

## Visualization experiments and what was kept

Prototyped on the real smoke runs and the synthetic fan-out; "kept" means it explained something no other view did as well.

| Representation | Verdict | Why |
|---|---|---|
| Git-style branch graph | **Kept (default of `branches`)** | Forks, concurrency, open sessions, per-branch model at a glance; recorded forks only |
| Swimlanes | Kept as a layout | Busy/idle time per agent |
| Hierarchical call tree | Kept as a layout | Only honest place for exclusive vs inclusive cost |
| Space-time diagram | Kept as a layout | Delegation messages and waiting; weak with many sessions |
| Flame (icicle) chart | Kept as a layout | Latency nesting; hides sibling concurrency |
| Composable timeline | **Kept** | One clock; readable with 2–4 tracks, not 14 |
| Context occupancy + composition blocks | **Kept** | Growth, compaction, reset; estimates hatched |
| Treemap of MCP footprint | **Kept** | One outsized response dominates, which is the story |
| Cumulative cost + cost by session | **Kept** | When and where cost accrued, no double counting |
| Sankey (model → session → tool) | Dropped | Implied causal flow the recording doesn't establish |
| Calendar/activity heatmap | Folded into track density bins | Little beyond binned density |
| All-metrics dashboard | Rejected | Overloaded; no single claim survived |
