# UAS explorer: story-driven replays of recorded agent sessions

Turns a [Unified Agent Session](https://github.com/github/gh-aw) (UAS) recording into an interactive slide:
sessions and subagents, model routing, context pressure, MCP payloads, cost and security interventions.
General trace navigation and run comparison: [execution traces](trace-exploration.md).

| Load | When you need |
|---|---|
| [uas-explorer-slide.md](uas-explorer-slide.md) | Put the explorer on a slide: `X.slide()` options, story steps, hiding built-in controls, views and tracks |
| [uas-explorer-data.md](uas-explorer-data.md) | Recordings: acquisition, sanitization, manifest, synthetic fixtures; semantic zoom; reading context/cost provenance |
| [uas-explorer-modules.md](uas-explorer-modules.md) | Architecture, writing a module, navigation/deep links/accessibility, testing and debugging, kept/dropped views |

## Shared rules

- **Replay only.** Never re-run an agent or invent telemetry; absent data shows a reason, never zero.
- Give each story **one** question (e.g. "where did the cost come from?"); never open on an all-metrics dashboard.
- Label synthetic recordings as synthetic on the slide.

| File | Role |
|---|---|
| `engine/uas.js` (`CracktroUAS`) | JSONL parser, index, aggregation queries, `stateAt`, replay model for `engine/sim.js` |
| `engine/uas-explorer.js` (`CracktroUASExplorer`) | Module registry, navigation/selection state, story steps, deep links, mounted UI, `slide()` |
| `engine/uas-modules.js` | Built-in timeline tracks and views, one `register()` call each |
| `starter/deck/feature-uas-explorer.js` | Feature-deck slide; worked five-step story |
| `uas/sanitize.mjs`, `uas/synthetic.mjs` | Sanitizer and credential scan; labelled synthetic fixtures |
| `refresh/uas-recordings.mjs`, [`refresh/uas-recordings.md`](refresh/uas-recordings.md) | Acquisition with `gh aw logs --format jsonl` and the manifest |
| `uas/recordings/` | Sanitized recordings and `manifest.json` (provenance, capability matrix) |
