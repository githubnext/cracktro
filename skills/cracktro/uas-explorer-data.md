# UAS explorer: recordings, zoom and telemetry provenance

Router and shared rules: [uas-explorer.md](uas-explorer.md).

## Recordings

Acquire real runs with [`refresh/uas-recordings.md`](refresh/uas-recordings.md). It runs exactly
`printf '%s\n' <ids> | gh aw logs --stdin --format jsonl -r <repo> --artifacts usage -o <dir>`, reads
`run-<id>/usage/aw_session.jsonl`, sanitizes each trace, refuses to write one still containing a token-like
string, and merges provenance into `manifest.json`.

**Sanitization guarantees** (`uas/sanitize.mjs`):

- Free text (prompts, messages, tool arguments/results, reasoning, commit messages) is measured, then removed; `chars`, UTF-8 `bytes` and `lines` stay in `data._redacted`.
- Long opaque identifiers become stable hashes.
- `actor`, `login`, `email`, `cwd`, `gitRoot` are dropped.
- The signed checkpoint is dropped; its digest stays in the manifest.
- `findSecrets()` must return nothing before a file is written; tests rescan every published file.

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

- Bytes, characters and tokens are separate units. MCP payloads report pre-redaction `chars` and `bytes`; tool definitions report bytes; token footprints only where measured.
- Each session has **exclusive** (own calls) and **inclusive** (own + descendants, each once) figures. Totals add exclusive figures; never add a parent's cost to its children's.
- Draw a fork edge only when the recording links the child to its spawning tool call, and a join only when result integration is recorded; otherwise the subagent floats without an edge and a note says why.
