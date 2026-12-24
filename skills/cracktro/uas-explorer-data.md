---
keywords: UAS, recordings, semantic zoom, cost telemetry, provenance, context
---

# UAS explorer: recordings, zoom and telemetry provenance

Rules: [uas-explorer.md](uas-explorer.md).

## Recordings

Follow [`refresh/uas-recordings.md`](refresh/uas-recordings.md):
`printf '%s\n' <ids> | gh aw logs --stdin --format jsonl -r <repo> --artifacts usage -o <dir>`.
The refresh sanitizes `run-<id>/usage/aw_session.jsonl`, refuses writes with remaining
token-like strings and merges provenance into `manifest.json`.

**Sanitization guarantees** (`uas/sanitize.mjs`):

- Measure then strip prompts, messages, tool arguments/results, reasoning and commit messages.
  Keep `chars`, UTF-8 `bytes`, `lines` in `data._redacted`.
- Long opaque ids → stable hashes.
- Drop `actor`, `login`, `email`, `cwd`, `gitRoot`.
- Remove signed checkpoint; retain manifest digest.
- Write only if `findSecrets()` returns nothing. Rescan every published file in tests.

**Manifest fields** per recording: `id`, `file`, `title`, `synthetic`; `source` (`tool`, `command`, `repository`, `runId`, `url`, `acquiredAt`); `run` (allow-listed summary); `episode` (relation to other runs: kind, confidence, roots, coverage); `schema` (UAS spec version, format version, unknown and native event types); `sanitizer` (version, redaction and thinning stats); `sha256`; `stats` (event, session, call, tool, intervention counts); `capabilities`; `gaps`. Top-level `groups` lists related recordings (e.g. a passing and failing run of one workflow).

| Recording | Kind | Events | Capabilities present | Not present |
|---|---|---|---|---|
| `smoke-copilot-47742106044` | real, success | 1210 | delegation, concurrency, models, routing, inference, cost, context, window, footprint, tools, MCP, tool definitions, large payload, network, blocked, security, safe outputs, retries | nested delegation, model transitions, compaction, reset, long-running, incomplete |
| `smoke-copilot-47812047778` | real, failure | 1174 | same as above | same as above |
| `synthetic-fan-out` | **synthetic** | 211 | every capability, incl. nested delegation, transitions, compaction, reset, long-running, an incomplete session | — |
| `synthetic-damaged` | **synthetic** | 23 | malformed lines, newer `formatVersion`, unknown event type, truncated tail, orphan subagent | most telemetry, on purpose |

- Synthetic fixtures carry `SYNTHETIC` in titles and `"synthetic": true`. Use them only for behaviour no available real run shows.
- Regenerate: `node uas/synthetic.mjs` (`fanOut`, `damaged`, `large({ agents, calls })`).
- `structure().capabilities` reports the matrix at runtime; views without data show "Not in this recording: …", not an empty chart.
- Vet a new recording with `CracktroUAS.parse(text).diagnostics`: malformed lines (with samples), unknown types, format version, truncated tail, untimed events, outliers.

## Semantic zoom

The visible span sets the level (`ZOOM`):

| Level | Span | Shows |
|---|---|---|
| `run` | ≥ 15 min | Phases, agent lifetimes, delegation, activity density, cumulative cost |
| `phase` | ≥ 2 min | Turns, call/tool density, context transitions, interventions |
| `turn` | ≥ 10 s | Inference calls, tool calls, payload sizes, routing |
| `event` | < 10 s | UAS events, network operations, RPC messages |

- Aggregates are bins computed in the worker (`bins: { n }`), drawn hatched/translucent, tooltip "aggregated: n items", always inspectable (inspector lists contents).
- Individual marks appear only when `detailed(result, ctx)` holds: result not truncated and within the viewport budget (~one mark per 6 px).
- Marks like busy periods merge in screen space, so element count depends on viewport width, not trace size.

## Reading context and cost telemetry

Every number shows a provenance badge:

| Badge | Meaning |
|---|---|
| **recorded** | Read from the recording, e.g. `usage` on `assistant.usage`, totals in `session.shutdown` |
| **derived** | Computed from recorded values with the recording's pricing, e.g. per-call `cost` |
| **estimated** | Modelled, e.g. context composition split by recorded proportions when only the total is measured |
| **unavailable** | Not recorded; hollow dotted mark, never zero |

- Separate units: MCP → pre-redaction `chars` and `bytes`; tool definitions → bytes;
  tokens only when measured.
- Sum **exclusive** costs (own calls). Never sum **inclusive** costs (own + descendants once)
  across parent and child.
- Fork requires recorded spawn-call link. Join requires recorded result integration.
  Missing evidence → omit edge, explain why.
