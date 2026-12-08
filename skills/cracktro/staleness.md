# Slide staleness

Slide staleness estimates how far a slide's factual claims may have drifted from the evidence
they rest on. Each slide gets a continuous score from `0.0` (just verified, evidence unchanged)
to `1.0` (maximally stale). The score is computed deterministically in JavaScript from Git
history and the calendar. It makes no LLM calls and adds no runtime dependencies.

Staleness is **independent of Story Rank** (`story-rank.md`). It lives in its own agent-only
`#### Evidence` field. It never reads or writes `#### Rank`, and the Rank fingerprint ignores
Evidence. Rank answers "how good is this slide?"; staleness answers "is this slide still true?".

Sources:

| Path | Role |
|---|---|
| `build/staleness.js` | Pure, git-free parsing, formatting and scoring; used by the slides parser and `build/cli.mjs --check` |
| `staleness/staleness.mjs` | CLI: collects Git diffs, then scores, explains, selects, infers manifests and re-baselines |
| `staleness/slide-freshness.md` | gh-aw workflow template for agentic freshness maintenance |

## Evidence manifest

The `#### Evidence` field goes after the other optional fields and **before** `#### Rank`. Like
Rank, it is never published.

```md
#### Evidence

verified: 0123456789abcdef0123456789abcdef01234567 2026-03-14
code: src/compiler/
config: .github/workflows/release.yml weight=4
docs: README.md
data: data/benchmarks.csv
```

- `verified: <full commit sha> <YYYY-MM-DD>` is optional. It records the revision at which the
  slide's claims were last checked, and the date. A slide without it has never been verified.
- Every other line is `<kind>: <repository-relative path> [weight=N]`, where kind is `code`,
  `docs`, `config` or `data`. Paths may be files or directories (a trailing `/` is optional).
  Directories aggregate every file beneath them.
- `weight=N` overrides the kind's default importance for that dependency. Use `weight=0` to
  keep a reference without scoring it.
- Parse errors (reported by every slides consumer, including `build/cli.mjs --check`):
  - a line that is not `key: value`
  - an unknown key
  - a repeated `verified` line or path
  - a path outside the repository (`../`)
  - an unknown option
  - a malformed `verified` value
  - an empty field

Do not hand-edit `verified`. `staleness.mjs verify` writes it, along with a normalized manifest
sorted by kind and then path.

## Scoring algorithm

For each slide with a `verified` baseline, the CLI diffs `verified..HEAD` once with rename
detection (`git diff -M --name-status` and `--numstat`). It also measures each dependency's
size at the baseline.

**Per-dependency drift** `d` in `[0, 1]`:

| Status at HEAD | `d` |
|---|---|
| unchanged | `0` |
| modified | `min(1, churn / (max(1, baseLines) × saturation))`, where `churn` = added + deleted lines |
| renamed | `max(renamePenalty, modified magnitude)`; for a directory, only when all its files move under one new prefix |
| deleted | `1` |
| added (did not exist at the baseline) | `1`: the slide was verified against nothing at that path |

Binary files count as one line. New files under a directory dependency add to its churn.

**Evidence drift** is the weighted mean `D = Σ wᵢdᵢ / Σ wᵢ`, where `wᵢ` is the dependency's
`weight=N` or else the kind default. `D = 0` when there are no dependencies or all weights are 0.
Drift is measured cumulatively against the baseline, so many small commits add up exactly like
one large one, and edits that are later reverted cancel out.

**Temporal decay** is `T = 1 − 2^(−age / halfLifeDays)`, where `age` is the number of whole UTC
days since the `verified` date. It is 0 on the day of verification, 0.5 after one half-life, and
tends to 1. It captures risk that no manifest can: external facts, unlisted dependencies and
shifting context.

**Score** is `S = clamp((w_drift · D + w_decay · T) / (w_drift + w_decay))`, rounded to three
decimals.

Special cases score `1.0`, with a reason:

- **Never verified.** There is no Evidence field or no `verified` line.
- **Baseline not in history.** The revision is unknown to the local clone. This happens with
  shallow checkouts or rewritten history. Use `fetch-depth: 0` in CI.

Each score carries `reasons` (for example `code src/cli.ts: modified, 120 lines churned`). Those
reasons drive the CLI's explanation.

### Factual vs rendering changes

Only manifest dependencies are scored. Changes to the slide's own rendering source
(`<deck>/deck/<id>.js`, else `<deck>/deck.js`) are reported separately as `rendering` and never
raise the score. Presentation edits do not make claims stale. The slides file and deck files
are also excluded from inferred manifests.

## Configuration

Every weight is an **initial heuristic**, not a calibrated constant. Override any subset in a
JSON file. Point the layout front matter at it with `staleness: <path>` (relative to the
repository root), or pass `--config FILE`. Nested objects merge with the defaults.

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
| `weights.drift`, `weights.decay` | Blend of evidence drift and decay (≥ 0, sum > 0) |
| `kinds.*` | Default importance per dependency kind (≥ 0) |
| `renamePenalty` | Minimum drift of a renamed dependency (0–1) |
| `saturation` | Fraction of a dependency's baseline size whose churn means full drift (> 0) |
| `budget`, `threshold` | Freshness workflow defaults: slides per run, minimum score to select |

Invalid values fail with `staleness config: …`.

**Calibration.** Treat each freshness run as a labelled sample. Record each reviewed slide's
score, drift, decay and outcome: still valid, corrected, or unverifiable. For example, record
them in the PR table. Then tune toward these goals:

- Corrected slides should outrank valid ones. If valid slides keep being selected, raise
  `saturation` or lower `weights.decay`.
- If corrections are found in low-scoring slides, lower `saturation` or raise that dependency's
  kind or `weight=N`.
- If decay dominates the selection, raise `halfLifeDays`.

Change one parameter at a time and note it in the PR.

## CLI

```sh
node <skill-dir>/staleness/staleness.mjs score [--ids a,b] [--json]      # rank all slides, stalest first
node <skill-dir>/staleness/staleness.mjs explain <id> [--json]           # per-dependency explanation
node <skill-dir>/staleness/staleness.mjs select [--budget N] [--threshold T] [--json]
node <skill-dir>/staleness/staleness.mjs manifest [--ids a,b] [--write]  # infer dependencies (dry run by default)
node <skill-dir>/staleness/staleness.mjs verify --ids a,b [--rev REV] [--date YYYY-MM-DD] [--prune] [--allow-frozen]
# common: [--slides FILE] [--deck DIR] [--root DIR] [--config FILE] [--head REV] [--now YYYY-MM-DD]
```

Defaults come from `.github/cracktro.md` (slides, deck and `staleness` config). Exit codes are
0 on success, 1 on a usage error and 2 on an error.

- **`score`** prints a Markdown table: rank, slide, score, drift, decay, age, baseline, number of
  changed dependencies, rendering changes and the main reason.
- **`explain`** lists every dependency with its status, churn, weight and drift, plus rendering
  changes.
- **`select`** picks up to `budget` unfrozen slides scoring at least `threshold`, stalest first.
  For each it prints a `review` command (`git diff -M <verified> <head> -- <paths>`).
  - The JSON form is `{ head, budget, threshold, selected, frozen }`.
  - Frozen slides (`#### Frozen`) are listed but never selected.
- **`manifest`** infers dependencies deterministically from tracked repository paths named in
  the slide's heading, summary, keywords, captions, reading text and deck source. Paths are
  classified by kind from their extension and directory.
  - It only adds dependencies and keeps `verified`.
  - It skips frozen slides unless they are named in `--ids`.
  - Review the result: inference finds mentioned paths, not every source a claim relies on.
- **`verify`** records the baseline (default `HEAD` and today, UTC) after the claims of the
  named slides have been confirmed.
  - It follows renamed dependencies to their new paths.
  - It refuses deleted or missing dependencies unless you pass `--prune`.
  - It refuses frozen slides unless you pass `--allow-frozen`.
  - It re-validates the slides file before writing.
  - Run it only after a successful check. Re-baselining resets drift and decay to 0.

Diagnostics also show staleness:

- `node <skill-dir>/story/check.mjs --inventory` appends the staleness table after the
  visualization inventory.
- `node <skill-dir>/build/cli.mjs --check` prints a git-free summary line: verified slides,
  manifests, and the oldest verification.

## Freshness workflow

`staleness/slide-freshness.md` is a gh-aw workflow template. Copy it to
`.github/workflows/cracktro-slide-freshness.md`, then:

- set its `allowed-files` to the layout's slides file and deck directory
- pin the skill release
- run `gh aw compile`

It runs weekly or on dispatch, with `budget` and `threshold` inputs, and checks out with
`fetch-depth: 0`. Each run:

1. Selects the stalest unfrozen slides within the budget.
2. Reviews each slide's evidence diff since its baseline, ignoring rendering changes.
3. Classifies each factual claim as still true, now false or unverifiable.
4. Makes the smallest targeted correction for false claims. It never regenerates, restructures,
   re-ranks or touches frozen slides.
5. Runs `verify` only for slides whose every claim is confirmed or corrected. Unverifiable
   slides keep their old baseline, and the run explains why.
6. Runs `build/cli.mjs --check` and opens one draft PR with a before/after score table, or
   calls `noop`.

## Limitations

- **Line churn is not meaning.** A one-character change to a constant can falsify a claim while
  a large reformat changes nothing. The score ranks review priority; it is not a validity verdict.
- **Manifests are only as good as their coverage.** Evidence outside the repository (external
  APIs, live metrics, third-party docs) is not diffed. Temporal decay is the only signal for it.
- **Claim edits are not detected.** Editing a slide's text does not reset its baseline; only
  `verify` does.
- **Full history is required.** A shallow clone or rewritten history makes baselines unresolvable,
  so the score is 1.0.
- **Directory dependencies aggregate.** Large directories dilute focused changes; prefer file
  paths for key claims.
- **Renames rely on Git's similarity detection (`-M`, 50%).** Heavily rewritten moves show as a
  deletion plus an addition.
- Binary files count as one line, so any change to one saturates quickly.
- Ages use whole UTC days and the `verified` date, not the commit date.
