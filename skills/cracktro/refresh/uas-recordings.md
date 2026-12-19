---
name: cracktro-refresh-uas-recordings
description: Acquire Unified Agent Session (UAS) recordings with `gh aw logs --format jsonl`, sanitize them and update the UAS explorer recording manifest.
---

# Refresh UAS recordings

**gh-aw-specific data source.** Read [Refresh paths and preview](README.md) for skill and host paths and
[`../uas-explorer.md`](../uas-explorer.md) for how the explorer uses recordings.

The explorer replays **recorded** sessions; it never re-runs an agent. This guide takes `aw_session.jsonl` from the
`usage` artifact of chosen GitHub Agentic Workflows runs and writes a sanitized copy plus `manifest.json` provenance.
Playback fetches only the published JSONL (no auth, no backend).

## 1. Pick runs

Choose runs that show the story's behaviour (delegation, routing fallback, a large MCP response, firewall denials, a
failure):

```bash
gh aw logs smoke-copilot -c 5 --format jsonl -r github/gh-aw | jq -c 'select(.type=="run") | .run | {run_id, conclusion, aic, turns, duration}'
```

Prefer real runs. When no real run shows a capability, use a labelled synthetic fixture (section 4); never edit a real
recording.

## 2. Acquire and sanitize

```bash
node "$SKILL_DIR/refresh/uas-recordings.mjs" --runs 47742106044,47812047778 -r github/gh-aw \
  --out <deck-dir>/uas --group smoke-copilot --group-title "Smoke Copilot: passing vs failing run"
```

It runs exactly `printf '%s\n' <ids> | gh aw logs --stdin --format jsonl -r <repo> --artifacts usage -o <tmp>`.
`--format jsonl` prints one object per line (`{"type":"progress"}`, `{"type":"run","run":{...}}`,
`{"type":"summary","data":{...}}`, `{"type":"complete"}`) and downloads `<tmp>/run-<id>/usage/aw_session.jsonl`.
Reuse a download offline:

```bash
gh aw logs ... -o /tmp/awlogs > /tmp/awlogs.jsonl      # once
node "$SKILL_DIR/refresh/uas-recordings.mjs" --from /tmp/awlogs --log /tmp/awlogs.jsonl --runs <ids>
```

Per run it:

1. Sanitizes with `uas/sanitize.mjs`:
   - Free text (prompts, messages, tool arguments and results, reasoning, commit messages) is **measured then
     removed**: `chars`, UTF-8 `bytes` and `lines` stay, the text doesn't.
   - Long opaque ids become stable hashes; people (`actor`, `login`, `email`) and local paths (`cwd`, `gitRoot`) are
     dropped; provenance is compacted.
   - The signed `session.checkpoint` is dropped (it can't verify a redacted copy); its digest stays in the manifest
     stats.
   - Thinning drops firewall markers that only echo another UAS record, debug-level proxy markers, and other runs'
     experiment rows.
2. Refuses to write if `findSecrets` still finds a token-like string.
3. Builds the trace with `engine/uas.js` to record event counts, the capability matrix and capability gaps.
4. Writes `<workflow>-<run>.jsonl` and merges a `manifest.json` entry: `source` (tool version, exact command,
   repository, run id, URL, acquisition time), allow-listed `run` metadata (never `actor`, local paths or branch
   names), `episode` (how `gh aw logs` related runs), `schema` (spec version, format version, unknown types),
   `sanitizer` stats, `sha256`, `stats`, `capabilities`, `gaps`.

`--group` means "selected together", not causally linked; only an `episode` or recorded
`parent_session_id`/`delegation` evidence establishes a link.

## 3. Check before publishing

```bash
node --test "$SKILL_DIR/uas/uas.test.mjs"      # includes the published-asset safety scan
grep -oE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}' <deck-dir>/uas/*.jsonl   # expect nothing
```

Open the explorer slide and read the capability panel (each view lists what the recording supports). Put the run ids
and acquisition date from the manifest in the speaker notes.

## 4. Synthetic fixtures

`node "$SKILL_DIR/uas/synthetic.mjs"` generates deterministic fixtures for behaviours real runs lack (nested and
concurrent subagents, model transitions, compaction, resets, incomplete telemetry) and a large benchmark trace. The
manifest marks them `synthetic: true` with a `purpose`, and the explorer labels them **SYNTHETIC** on screen. Never
present their numbers as measurements.
