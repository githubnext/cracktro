# Slide staleness

A deterministic score from `0.0` (just verified, evidence unchanged) to `1.0` (maximally stale) estimating how far a
slide's factual claims may have drifted from their evidence. Computed in JavaScript from Git history and the calendar:
no LLM calls, no runtime dependencies.

Staleness is **independent of Story Rank** (`story-rank.md`): it lives in its own agent-only `#### Evidence` field,
never reads or writes `#### Rank`, and the Rank fingerprint ignores Evidence. Rank = "is it good?"; staleness = "is
it still true?".

| Path | Role |
|---|---|
| `build/staleness.js` | Pure, git-free parsing, formatting and scoring; used by the slides parser and `build/cli.mjs --check` |
| `staleness/staleness.mjs` | CLI: collects Git diffs; scores, explains, selects, infers manifests, re-baselines |
| `staleness/slide-freshness.md` | gh-aw workflow template for agentic freshness maintenance |

## Evidence manifest

`#### Evidence` goes after the other optional fields and **before** `#### Rank`; never published.

```md
#### Evidence

verified: 0123456789abcdef0123456789abcdef01234567 2026-03-14
code: src/compiler/
config: .github/workflows/release.yml weight=4
docs: README.md
data: data/benchmarks.csv
```

- `verified: <full commit sha> <YYYY-MM-DD>` (optional): revision and date the claims were last checked. Absent =
  never verified. Never hand-edit it; `staleness.mjs verify` writes it and normalizes the manifest (sorted by kind, then
  path).
- `bibliography: <12 hex characters>`: `verify` records this fingerprint for slides citing
  [public references](bibliography.md). Review changed sources and their claims before re-verifying.
- Other lines: `<kind>: <repository-relative path> [weight=N]`, kind ∈ `code`, `docs`, `config`, `data`. Files or
  directories (trailing `/` optional); a directory aggregates every file beneath it.
- `weight=N` overrides the kind default; `weight=0` keeps a reference without scoring it.
- Parse errors (reported by every slides consumer, including `build/cli.mjs --check`): non `key: value` line, unknown
  key, repeated `verified` line or path, path outside the repository (`../`), unknown option, malformed `verified`,
  empty field.

## Scoring algorithm

Per slide with a `verified` baseline, the CLI diffs `verified..HEAD` once with rename detection
(`git diff -M --name-status` and `--numstat`) and measures each dependency's size at the baseline.

**Per-dependency drift** `d` ∈ `[0, 1]`:

| Status at HEAD | `d` |
|---|---|
| unchanged | `0` |
| modified | `min(1, churn / (max(1, baseLines) × saturation))`, `churn` = added + deleted lines |
| renamed | `max(renamePenalty, modified magnitude)`; a directory only when all its files move under one new prefix |
| deleted | `1` |
| added (absent at baseline) | `1`: the slide was verified against nothing at that path |

Binary files count as one line. New files under a directory dependency add to its churn.

- **Evidence drift** `D = Σ wᵢdᵢ / Σ wᵢ` (`wᵢ` = `weight=N` or kind default); `D = 0` with no dependencies or all
  weights 0. Cumulative against the baseline: many small commits add up like one large one; reverted edits cancel.
- **Temporal decay** `T = 1 − 2^(−age / halfLifeDays)`, `age` = whole UTC days since the `verified` date. Captures
  what no manifest can: external facts, unlisted dependencies, shifting context.
- **Score** `S = clamp((w_drift · D + w_decay · T) / (w_drift + w_decay))`, rounded to three decimals.
- Scores `1.0` with a reason: **never verified** (no Evidence field or no `verified` line); **baseline not in
  history** (shallow clone or rewritten history; use `fetch-depth: 0` in CI).
- Each score carries `reasons` (e.g. `code src/cli.ts: modified, 120 lines churned`) that drive `explain`.

**Factual vs rendering changes.** Only manifest dependencies are scored. Changes to the slide's own rendering source
(`<deck>/deck/<id>.js`, else `<deck>/deck.js`) are reported as `rendering` and never raise the score. The slides file
and deck files are also excluded from inferred manifests.

## Configuration

Every weight is an **initial heuristic**, not a calibrated constant. Override any subset in a JSON file referenced by
the layout front matter `staleness: <path>` (repository-relative) or `--config FILE`; nested objects merge with the
defaults.

```json
{
  "halfLifeDays": 180,
  "weights": { "drift": 0.75, "decay": 0.25 },
  "kinds": { "code": 3, "data": 3, "config": 2, "docs": 1 },
  "renamePenalty": 0.25,
  "saturation": 0.5,
  "budget": 3,
  "threshold": 0.3
}
```

| Key | Meaning |
|---|---|
| `halfLifeDays` | Days until temporal decay reaches 0.5 (> 0) |
| `weights.drift`, `weights.decay` | Blend of drift and decay (≥ 0, sum > 0) |
| `kinds.*` | Default importance per dependency kind (≥ 0) |
| `renamePenalty` | Minimum drift of a renamed dependency (0–1) |
| `saturation` | Fraction of a dependency's baseline size whose churn means full drift (> 0) |
| `budget`, `threshold` | Freshness workflow defaults: slides per run, minimum score to select |

Invalid values fail with `staleness config: …`.

**Calibration.** Treat each freshness run as labelled samples: record each reviewed slide's score, drift, decay and
outcome (valid, corrected, unverifiable), e.g. in the PR table. Change one parameter at a time and note it in the PR.

- Valid slides keep being selected → raise `saturation` or lower `weights.decay`.
- Corrections found in low-scoring slides → lower `saturation` or raise that kind or `weight=N`.
- Decay dominates selection → raise `halfLifeDays`.

## CLI

```sh
node <skill-dir>/staleness/staleness.mjs score [--ids a,b] [--json]      # rank all slides, stalest first
node <skill-dir>/staleness/staleness.mjs explain <id> [--json]           # per-dependency explanation
node <skill-dir>/staleness/staleness.mjs select [--budget N] [--threshold T] [--json]
node <skill-dir>/staleness/staleness.mjs manifest [--ids a,b] [--write]  # infer dependencies (dry run by default)
node <skill-dir>/staleness/staleness.mjs verify --ids a,b [--rev REV] [--date YYYY-MM-DD] [--prune] [--allow-frozen]
# common: [--slides FILE] [--deck DIR] [--root DIR] [--config FILE] [--head REV] [--now YYYY-MM-DD]
```

Defaults come from `.github/cracktro.md` (slides, deck, `staleness` config). Exit codes: 0 success, 1 usage error,
2 error.

- **`score`**: Markdown table of rank, slide, score, drift, decay, age, baseline, changed dependencies, rendering
  changes, main reason.
- **`explain`**: each dependency's status, churn, weight and drift, plus rendering changes.
- **`select`**: up to `budget` unfrozen slides scoring ≥ `threshold`, stalest first, each with a `review` command
  (`git diff -M <verified> <head> -- <paths>`). JSON: `{ head, budget, threshold, selected, frozen }`. Frozen slides
  (`#### Frozen`) are listed, never selected.
- **`manifest`**: deterministically infers dependencies from tracked paths named in the slide's heading, summary,
  keywords, captions, reading text and deck source; kind from extension and directory. Only adds, keeps `verified`,
  skips frozen slides unless named in `--ids`. Review the result: it finds mentioned paths, not every source a claim
  relies on.
- **`verify`**: records the baseline (default `HEAD` and today, UTC) after the named slides' claims are confirmed.
  Follows renames; refuses deleted or missing dependencies without `--prune` and frozen slides without
  `--allow-frozen`; re-validates the slides file before writing. Run only after a successful check; it resets drift
  and decay to 0.

Also shown by `node <skill-dir>/story/check.mjs --inventory` (table after the visualization inventory) and
`node <skill-dir>/build/cli.mjs --check` (git-free summary: verified slides, manifests, oldest verification).

## Freshness workflow

Copy `staleness/slide-freshness.md` to `.github/workflows/cracktro-slide-freshness.md`, set `allowed-files` to the
layout's slides file and deck directory, pin the skill release, and run `gh aw compile`. It runs weekly or on dispatch
(`budget`, `threshold` inputs) with `fetch-depth: 0`. Each run:

1. Selects the stalest unfrozen slides within budget.
2. Reviews each slide's evidence diff since its baseline, ignoring rendering changes.
3. Classifies each factual claim: still true, now false, or unverifiable.
4. Makes the smallest targeted correction for false claims; never regenerates, restructures, re-ranks or touches
   frozen slides.
5. Runs `verify` only when every claim is confirmed or corrected; unverifiable slides keep their baseline with an
   explanation.
6. Runs `build/cli.mjs --check` and opens one draft PR with a before/after score table, or calls `noop`.

## Limitations

- **Line churn is not meaning**: a one-character constant change can falsify a claim; a reformat changes nothing. The
  score ranks review priority, not validity.
- **Coverage**: evidence outside the repository (external APIs, live metrics, third-party docs) isn't diffed; only
  decay covers it.
- **Claim edits aren't detected**: editing slide text doesn't reset the baseline; only `verify` does.
- **Full history required**: shallow or rewritten history makes baselines unresolvable (score 1.0).
- **Directories aggregate**: large directories dilute focused changes; prefer file paths for key claims.
- **Renames** rely on Git similarity (`-M`, 50%); heavily rewritten moves show as delete + add.
- Binary files count as one line, so any change saturates quickly.
- Ages use whole UTC days from the `verified` date, not the commit date.
