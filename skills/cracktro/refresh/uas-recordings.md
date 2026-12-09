---
name: cracktro-refresh-uas-recordings
description: Acquire Unified Agent Session (UAS) recordings with `gh aw logs --format jsonl`, sanitize them and update the UAS explorer recording manifest.
---

# Refresh UAS recordings

**gh-aw-specific data source.** Read [Refresh paths and preview](README.md) first for active skill and host paths,
and [`../uas-explorer.md`](../uas-explorer.md) for what the explorer does with the recordings.

The UAS explorer replays **recorded** agent sessions; it never re-runs an agent. This guide acquires the
`aw_session.jsonl` trace from the `usage` artifact of chosen GitHub Agentic Workflows runs and writes a sanitized
presentation copy plus `manifest.json` provenance. Playback needs no authentication or backend: the deck only
fetches the published JSONL files.

## 1. Pick runs

Choose runs that show the behaviour the story is about (delegation, routing fallback, a large MCP response, firewall
denials, a failure). Inspect candidates first:

```bash
gh aw logs smoke-copilot -c 5 --format jsonl -r github/gh-aw | jq -c 'select(.type=="run") | .run | {run_id, conclusion, aic, turns, duration}'
```

Prefer real runs. When a capability does not occur in any real run, use a clearly labelled synthetic fixture
(`node "$SKILL_DIR/uas/synthetic.mjs"`, section 4) rather than editing a real recording.

## 2. Acquire and sanitize

```bash
node "$SKILL_DIR/refresh/uas-recordings.mjs" --runs 47742106044,47812047778 -r github/gh-aw \
  --out <deck-dir>/uas --group smoke-copilot --group-title "Smoke Copilot: passing vs failing run"
```

The script runs exactly:

```bash
printf '%s\n' <ids> | gh aw logs --stdin --format jsonl -r <repo> --artifacts usage -o <tmp>
```

`--format jsonl` prints one JSON object per line on stdout (`{"type":"progress"}`, `{"type":"run","run":{...}}`,
`{"type":"summary","data":{...}}`, `{"type":"complete"}`) and downloads each run's artifacts to
`<tmp>/run-<id>/usage/aw_session.jsonl`. To reuse a previous download without network access:

```bash
gh aw logs ... -o /tmp/awlogs > /tmp/awlogs.jsonl      # once
node "$SKILL_DIR/refresh/uas-recordings.mjs" --from /tmp/awlogs --log /tmp/awlogs.jsonl --runs <ids>
```

For each run it:

1. Sanitizes the trace with `uas/sanitize.mjs`. Free text (prompts, messages, tool arguments and results, reasoning,
   commit messages) is **measured then removed**: `chars`, UTF-8 `bytes` and a `lines` count stay, the text does not.
   Long opaque identifiers are replaced by stable hashes, people (`actor`, `login`, `email`) and local paths
   (`cwd`, `gitRoot`) are dropped, provenance is compacted, and the signed `session.checkpoint` is dropped (it cannot
   verify a redacted copy; its digest is kept in the manifest stats). Thinning drops firewall markers that only echo
   another UAS record, debug-level proxy markers and experiment rows of other runs.
2. Refuses to write if the credential scan (`findSecrets`) still finds a token-like string.
3. Builds the trace with `engine/uas.js` to record event counts, the capability matrix and the capability gaps.
4. Writes `<workflow>-<run>.jsonl` and merges an entry into `manifest.json`:
   `source` (tool version, exact command, repository, run id, URL, acquisition time), allow-listed `run` metadata
   (never `actor`, local paths or branch names), `episode` (how `gh aw logs` related the run to others),
   `schema` (spec version, format version, unknown types), `sanitizer` stats, `sha256`, `stats`, `capabilities`
   and `gaps`.

`--group` records which recordings belong together. A group means "selected together"; it does not imply a causal
link. Only an `episode` or recorded `parent_session_id`/`delegation` evidence establishes one.

## 3. Check before publishing

```bash
node --test "$SKILL_DIR/uas/uas.test.mjs"      # includes the published-asset safety scan
grep -oE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}' <deck-dir>/uas/*.jsonl   # expect nothing
```

Then open the explorer slide and read the capability panel: every view lists what the recording supports. Update
the story's speaker notes with the run ids and acquisition date from the manifest.

## 4. Synthetic fixtures

`uas/synthetic.mjs` generates deterministic fixtures for behaviours the real runs lack (nested and concurrent
subagents, model transitions, compaction, resets, incomplete telemetry) and a large trace for benchmarks. They are
written with `synthetic: true` and a `purpose` in the manifest, and the explorer labels them **SYNTHETIC** on screen.
Never present their numbers as measurements.
