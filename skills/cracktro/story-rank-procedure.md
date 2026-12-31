---
keywords: story rank procedure, rank.mjs, Playwright MCP, playwright-cli, fingerprints, stored ranks, generation report, heading mismatch, --verify-current, band headers
---

# Story rank: procedure

Apply [Rank rubric, flags and shared rules](story-rank.md#rubric-03-each).

## Tools (`story/`)

| File | Role |
|---|---|
| `rank-extract.js` | Page-side extractor and capturer (`window.CracktroRank`; tests `rank-extract.test.mjs`). Needs a runtime with `controller.capture()` and `controller.motionState()`; otherwise it stops and asks for an update (`update.md`) |
| `receive.mjs` | Loopback receiver that saves what the page POSTs |
| `mcp-rank.mjs` | Temporary loopback bridge for a Playwright MCP browser; saves extracts and final captures |
| `rank.mjs` | `extract`, `signals`, `locate`, `total`, `score`, `rank`, `store` CLI (tests `rank.test.mjs`) |
| `rank.mjs image --review FILE` | [Grade a rendered image review](image-quality.md), independently of the slide total |
| `rank.mjs adventure --review FILE`, `timeline.mjs FILE` | [Role fitness, band gaps, journey review and pacing](adventure-profile.md); private, not cached slide totals |
| `merge-slides.mjs` | Slide-by-slide `slides.md` merge for child branches ([story-rank-remake.md](story-rank-remake.md#parallel-sessions)) |
| `build/rank.js` | Rubric criteria, `RUBRIC` version, `#### Rank` field parser |

From outside the layout root, pass `--slides <slide-list>` to `signals` or
`locate`. They use the layout that names that slide list, or a `deck.js` beside
it. For a detached list, pass `--deck <deck-directory>` explicitly. That
directory includes `deck.js` and `deck/<id>.js`; passing a `.js` file selects
only that file. Inside a configured layout, omit both flags to use its defaults.

Ranking extracts wait for localization to initialize, select the deck's source
locale, and allow its rendered text to settle before capturing. `signals`
rejects captured headings that do not match the source `slides.md` heading;
ordinary inline text is preserved alongside styled spans, and rendered line
breaks count as spaces. Liveness-only signals skip this comparison because
they do not create review fingerprints.

## Stored ranks (mandatory)

Store scores in agent-only `slides.md` → `#### Rank`. Never publish.

- `fingerprint`: slide block (`deck.js` or `deck/<id>.js`), Heading, Notes, Summary, Captions,
  Visualization, slide citations and resolved records. Excludes citation order, `display`, rendered text.
  `signals` checks rendered IDs against `images.json`; hash only matching entries.
- Resolve static `CracktroDeck.slide({ … })` (compact OK) or outermost `{ … }` / bare
  `out.push({ … });` declaring literal `id:`. Fallback: method source, then runtime-helper kicker
  (`aw.concept`). Duplicate ID or no unique block (`deck block not found`) → never cache.
  `locate` reports file, ID and expected registration on failure.
- Runtime-generated headers use the literal `bands` tuple or object with an explicit
  unique header ID and its ordered slide agenda. Each header also tracks the miniature
  map and part numbering: row order, labels (kicker, title or solo label), header markers
  and main-line slide counts. Another band's question or subtitle affects only its own
  header. Dynamic or ambiguous specs cannot be cached. Use literal slide `group` values:
  a variable or shorthand `group` leaves every header's map unresolved.
  Use rendered `signals` records to score these headers; no slide module is required.
- `signals` → `cached` only for resolved block, matching fingerprint, `rubric` = `build/rank.js`
  `RUBRIC` and `still-switch` `encoding` ≤1. Prints pending IDs. `rank` reuses cached scores
  omitted from `scores.json`. Write via `store` or `score --store` only, never by hand.
- Criteria, weight or anchor change → bump `RUBRIC`. Shared helper edit (`repoWidget`, `kpi`)
  → rejudge callers; top-level helpers outside blocks aren't hashed.

## Read-only total

Weighted 0–100, no `slides.md` edits:

```bash
node <skill-dir>/story/rank.mjs total <slide-id> --scores "$TMPDIR/slide-scores.json"
```

- Supply one review or an array (`scores.json`); rubric values are validated:
  `[{ "id": "slide-id", "scores": { "thesis": 2, "arc": 2, "focus": 2, "encoding": 2, "evidence": 1, "voice": 2, "memorability": 2 }, "why": "one-line reason" }]`.
- Omit `--scores` → stored Rank or none. Missing layout → `--slides` (stored Rank only).

## Runtime integration

Keep the producer's [layout review](remake-card.md#minimize-the-rendered-layout) separate
from visual judgment. `card/finish.mjs --scores` and ranked JSON show integration per
reviewed slide. `rank --summary` pools roles across reviewed, non-frozen ranked slides:
percent reused out of reused plus missed, rounded to a whole number. Necessary custom
work is excluded; no eligible roles means `null` (N/A), not 100. `candidates` lists
slides with misses. Report the score, counts, reviewed coverage and remaining misses
in the generation report, alongside `missing` Rank IDs.

This is advisory, not a Story Rank criterion or gate. Inventories live in scratch
score files, not `#### Rank`. Cached or older entries without one are `unreviewed`;
if none are supplied the integration report is absent (unknown).

## Record one review

Pipe independent review JSON to `score`. Coordinator alone adds `--store` after merged-slide review:

```bash
printf '%s\n' "$REVIEW_JSON" | node "$SKILL_DIR/story/rank.mjs" score "$SLIDE_ID" --scores - --store --records "$RECORDS"
```

- `score` reads stdin by default, or use `--scores FILE`. `--scores -` also works with `total`, `rank` and `store`.
- `score` validates the object or array, prints only the numeric total and saves a one-entry array
  in `.cracktro-work/rank/<slide-id>.json` under the nearest layout root or working directory.
  Never commit or force-add it.
- Only `--store` requires a deck and updates `#### Rank`. Use merged `signals` fingerprints
  and flags via `--records FILE` (required for the `still-switch` [cap](story-rank.md#rubric-03-each)
  and helpers lacking unique blocks). Otherwise `score` fingerprints fields and the unique `id:` block.
  Overrides: `--slides FILE`, `--deck FILE`, `--date YYYY-MM-DD`.
- `score` validates the shape and computes a total; it does not establish independent review or full motion.
  Neither totals, stored Rank nor `story/check.mjs --no-rank` prove gate passage.

## Procedure

Delegate browser work to the Rank runner. Initially and after every integrated merge or fix,
use `verify/integrated.mjs` with full SHA, changed IDs and host checks (`child-sessions-review.md`
§Integrated revision verification). Keep records and captures on disk for reviewers (§Visual handoff).
Send text only to the coordinator, who alone merges, gates and stores ranks.

Never invent scores, reuse another slide's scores or tune scores to meet a target. Source-only judgment
cannot replace independent rendered review. Missing browser, captures, extract or independent reviewer:
name the blocker; never store or pass unverified scores. For unsupported prior scores, re-extract and independently rejudge with `signals --fresh`.
Unscored slides or a non-empty `judge:` list are work, not a blocker: launch the reviewers (§3), then store and rank.
A Story Rank request that stops at `signals` or a failing `rank` gate is incomplete.

Check explicit minimums above 85 as acceptance thresholds on requested ranked rows alongside deck and finale gates. No separate retries.

**Story Rank target: 85/100; distribution: at least 80% of ranked slides. Hard floor: 70/100.**
Include titles and band headers. [Boringness](story-rank.md#rubric-03-each) above 1/3 fails separately.

- Step 3: explicitly judge new titles/headers (`judge:` omits). Step 4: `rank --all`.
- Review renders; revise all below 70 and enough below 85 for target share. Re-extract and
  re-rank before storing passes. Require [finale gate](#finale-gate).
- Missing/stale scores fail. Step 6 for remakes only.

### Bounded refinement

1. Establish a current independent baseline. Prioritize floor, boringness, finale and requested
   minimums, then only enough misses to meet the 85+ share. Stale or missing evidence blocks review.
2. Allow **at most three refinement rounds per generation run after the baseline** across all slides
   and gates. Count every dispatched batch, including targeted fixes, remakes and failed attempts.
   Integrate accepted changes, extract the full deck and obtain independent review before another round.
   Re-judge only slides whose extract fingerprint changed: after adjudicating a round, run
   `rank.mjs store` so `signals` marks unchanged slides `cached` and `rank` merges their scores.
   Without `store`, `signals` lists every slide on `judge:` again.
   Fresh reviewers can differ by 15+ points on an unchanged slide: that is noise,
   not a regression, and re-judging it spends review without improving the deck.
   Each refined slide is **slide-producer work**: brief it with the [role template](child-sessions-roles.md#brief-template)
   (preload `remake-card.md` alone, not `optimize/SKILL.md`) and require its
   `card/finish.mjs <id> [--shared]` result, including chart motion, before integration.
   Technical re-extraction grants no edits. Never reset on SHA, reviewer, phase or gate changes.
3. If an edited slide still fails without beating its best independent total this run, or repeats
   a boringness or liveness failure, require a **concept reset** next. Preserve rubric, facts,
   evidence and role. Change primary encoding **and** reveal or audience action; title, animation
   or layout alone won't do. Record both concepts.
4. Require journal acceptance of `started` before edits. Rejected → change approach or omit
   stopped slide, never change UUID. Reset stalls → stop slide. Gates pass, evidence missing or
   budget spent → stop run. Keep latest build- and fact-checked version. Unmet → **incomplete**;
   missing evidence → **blocked**. Give next concept or decision. New run needs user authorization.
   Never lower thresholds or block otherwise valid Pages build over Rank.

### Generation report

Kickoff → `uuidgen`, append `discovery` to tracked deck `.github/cracktro-generation.jsonl`.
Append verdict per phase and Rank round, even early stops. Sole writer:

```bash
node <skill-dir>/story/generation-log.mjs --deck "$DECK_ROOT" < event.json
```

One object per event: `run` (fixed UUID), `phase`
(`discovery`, `synthesis`, `story`, `design`, `production`, `integration`, `verification`,
`rank`, `pages-staging`, `publishing`, `completion`), and `status` (`started`, `passed`, `incomplete`,
`blocked`, `skipped`). Supply `revision` (full audited SHA, when applicable) and `reason`
(`missing-evidence`, `gate-miss`, `stalled`, `budget-exhausted`, `check-failed`, `not-requested`,
or `not-applicable`) when known. Record skipped phases rather than calling them passed.

Rank events:

- Require `round`: baseline verdict `0`; `1`, `2`, `3` → `started` before dispatch, verdict after.
  Optional `rank`: `min`, `median`, `ranked`, `targetCount`, `targetRequired`, boolean `liveness`, `slides`.
- Per slide: one-based `position` at revision; stable numeric `slot` = baseline position
  (defaults to `position`). Preserve across moves.
- Start: every attempt with `approach` (`targeted`, `remake`, `concept-reset`), no scores/criteria.
- Verdict: baseline known candidates or every reviewed-round attempt with `score`, blocking
  `criteria` (`[]` if none): `floor`, `target`, `boringness`, `finale`, `requested-minimum`,
  `liveness`, `missing`, `stale`. Omit unknown measurements. Missing evidence → `blocked`.
  `belowTarget` and `longestQuiet` are diagnostic lists, not automatic failures.
  They flag slides only when the corresponding distribution or liveness gate fails.
  `--ids` limits the recorded attempts, not the deck-wide gates or finale check.
- Derive verdicts from `rank --summary` output (stdout line) and its `--json` rows instead of
  hand-mapping. Positions follow the canonical slide list; add `requested-minimum` yourself
  (edit a `--dry-run` event, then pipe it in):

  ```bash
  node <skill-dir>/story/generation-log.mjs --deck "$DECK_ROOT" --rank-verdict --run "$RUN" \
    --round 1 --summary rank-summary.json --ranked ranked.json --ids "$ATTEMPTED_IDS" \
    [--slot ID=BASELINE_POSITION] --revision "$REVISION"
  ```
- Log enforces rounds and stalls only. Verify concept change and review independence separately.
  Incomplete history → separate retrospective run, audited phases/baseline only. Never invent events or scores.

Coordinator alone appends and commits; children return structured observations. Briefs: repo-relative
journal path, UUID, reachable checkpoint ref. Isolated → fetch coordinator ref;
`git show <checkpoint-ref>:<deck-relative-path>/.github/cracktro-generation.jsonl` (root path for root
decks). Refresh ref via authorized Git sharing before dependent work. Deck repo only; no parent-local
paths. Append corrections, never rewrite. Exclude titles, slide IDs, prompts, source URLs, audience
details, user/reviewer identities, raw errors, absolute paths and captures.

Journal + private evidence → session artifact `generation-report.md`. Never Git or Pages.
Audit clean revision (paper decks: run `paper/finish.mjs`) **before** final verdict commit.
Record audited SHA, not journal-only commit. Journal leaves paper fingerprint unchanged.

- **Current result:** revision, completion, separate preview/Pages status, next actor.
  Local staging ≠ deployment.
- **Rank:** baseline and each round's revision, slide IDs, before/after scores and failed criteria, attempted
  concepts, and why refinement stopped. Link or name the current `rank-report.json` and `liveness.json`
  when available. Include minimum, median, 85+ count/required and share, below-floor and below-target IDs,
  boringness failures, missing or stale IDs, liveness and finale ID/score, and any requested minimums.
  Label old rounds as historical; use `unknown` when current evidence is absent.
- **Intervention:** unmet gates, next move per blocker or missing check. Always share report path.
  List open [blocked resources](blocked-resources.md) by ID, with restricted details only here.
  Never treat report as finish evidence.

### 1. Extract

**GitHub sandbox: use Playwright MCP only.** The Rank CLI and integrated verifier
select `mcp` when `ADC_SANDBOX_ID` is set or `PLAYWRIGHT_MCP_SANDBOX=true`.
Pass `--browser mcp` explicitly on other MCP-only hosts. Don't install or launch
local browsers as a sandbox fallback.

`rank.mjs extract`, `signals` and `liveness` with `--url`, and
`verify/integrated.mjs --serve`, accept the same `--browser` option:

| Driver | Requirements |
|---|---|
| `mcp` | Run the command attached in the background. In a dedicated Playwright MCP tab, resize to 1280×720 **before** navigating to the loopback URL printed on stderr. Keep the tab active until exit. Check browser errors and close only that tab. |
| `playwright-cli` | Local `@playwright/cli` or `playwright-cli` on PATH. Rank opens and closes a private named session. |
| `chrome` | Installed Chrome or Chromium, optionally `CHROME_PATH`. Rank uses a temporary profile and a private debugging pipe; no Playwright package needed. |
| `playwright` | Local default: Playwright Node API with Chromium (see [setup](setup-verify.md#optional-screenshot-verification)). |

The first three use a reviewed loopback HTTP preview and external engine files.
Give the bridge the final preview URL, including any trailing slash. It forwards
only local paths and queries to that fixed preview host and port, never redirects.
Use a light color scheme, device scale 1 and full motion. Never expose the bridge
URL, paste script text into a driver or substitute screenshots for records.
MCP is an agent handoff, not a shell invocation: if it cannot reach loopback,
report the blocker. No driver switches on failure. Use the command exit code and
keep stdout for results. Browser choice doesn't apply to `--extract` or scoring.

Extract first and final states with `?motion=1`. For example:

```bash
node <skill-dir>/story/rank.mjs signals --browser mcp --url "$DECK_URL" --out "$TMPDIR/rank/records.json"
```

Captures and scoring → browser. Run from repo root with layout serve root:

```bash
node <skill-dir>/story/rank.mjs extract --url "$preview" --out "$TMPDIR/rank/extract.json"
```

Create the output directory first. This captures the full deck at full motion
and writes raw records for `signals`, `liveness` and `paper/finish.mjs`.
Reuse the same extract for checks of the same revision. `signals --url`
writes enriched review records, not raw extract records.

For standalone MCP diagnostics with final JPEGs as well as a raw extract,
start a private preview and use a new, empty directory outside the worktree:

```bash
node <skill-dir>/story/mcp-rank.mjs --url "$DECK_URL" --slides "$SLIDES" --out "$TMPDIR/rank-mcp"
```

In the MCP browser, use a dedicated tab, set the viewport to 1280×720 and
navigate to the printed loopback URL. Wait for the command to finish and inspect
the MCP browser's console and page errors; any errors block the evidence. The
bridge forces `?motion=1`, loads the reviewed extractor and runner as external
files, and saves raw `records.json` and one final JPEG per slide. It rejects
reduced motion, heading mismatches and missing or indeterminate captures. A
heading mismatch exits nonzero after saving the raw extract and captures; only
the score-free liveness check can use that extract until the mismatch is fixed.
Use `records.json` as `--extract` in the commands below, with a different
`--out` for enriched signals. Stop the private preview afterward.

The standalone bridge does not verify a revision. For review evidence run
[`verify/integrated.mjs --serve --browser mcp`](child-sessions-review.md#integrated-revision-verification)
instead. Neither path replaces independent rendered review.

For manual browser capture instead:

```bash
node <skill-dir>/serve.mjs --port 0                                        # run async, attached
node <skill-dir>/story/receive.mjs --dir "$TMPDIR/rank" --port <rx>          # run async, attached
```

- `<rx>`: free local port (default 4330). Serve only locally shareable files.
- The receiver accepts only loopback `Host` headers and loopback (or absent) `Origin`; load the deck from `http://127.0.0.1` or `http://localhost` (not `file://`). Bodies are capped at 64 MiB.
- Dedicated ranking tab: `?motion=1`; remove overriding `motion=` hash.
- **Full motion (mandatory):** require `CracktroDeck.deck().motionState().reduced` `false` for [step motion](story-rank.md#step-motion).
  - `source: "deck"`: reload with `?motion=1`.
  - `source: "system"` overrides `motion=1` → disable in ranking browser or emulate
    `prefers-reduced-motion: no-preference` per tab (CDP `Emulation.setEmulatedMedia`).
    Never change viewer browser or persisted preferences (Q, `controller.motion`).
  - Extractor records motion per slide; rejects reduced motion and mid-run changes.
    `CracktroRank.start({ accessibility: true })` → separate accessibility check only.
    Sets `motion.accessibility`, skips `stepMotion`; `signals` rejects even under full motion.
- Integrated verifier: load reviewed installed `story/rank-extract.js` externally.
  Wait for `CracktroRank.extract` to be callable; inserting the module alone does not guarantee readiness.
  Never pass JavaScript text via browser driver or inject inline scripts.
- In page: poll, never block.

```js
CracktroDeck.deck().motionState(); // { reduced: false, ... } or fix it first
CracktroRank.start();   // options: { settle, step, maxSteps, cap, only: [ids], accessibility }
CracktroRank.state();   // poll until done (about 2 s per slide)
fetch("http://127.0.0.1:<rx>/extract.json", { method: "POST", body: JSON.stringify(CracktroRank.result()) });
```

- POST extract to receiver (`$TMPDIR/rank/extract.json`), never agent context.
- `text.first` ← forward entry. `text.last`, `numbers`, `words.last` ← `controller.capture()`
  (PDF path: exhaust steps/autoplay; loops and clocks hold `still()`).
- `final`: `still`, `steps` or `indeterminate` (`tick()` without `still()` or endless steps → `unverified-final`).

### 2. Signals

```bash
node <skill-dir>/story/rank.mjs signals --extract $TMPDIR/rank/extract.json --out $TMPDIR/rank/records.json [--fresh]
```

- Join `slides.md` Summary, Captions, Visualization, Rank → `kind` (headers/title/exempt definitions),
  fingerprints, `cached` (unless `--fresh`), flags, `judge: <ids>`.
- `signals` and integrated verification compare each in-scope slide's first rendered heading
  with its [Markdown heading](slides.md), including punctuation. On mismatch, align the two
  without changing the ID and re-extract before sending records to reviewers.
- Missing motion/final state, reduced motion or accessibility review → exit 1; re-extract.
- Ranks predating motion checks → one `--fresh` pass and `store` for verified baseline.

### 3. Judge

- Judge every non-frozen ID on `judge:`, including the title and band headers.
  Definitions are excluded. Rerank requested → `--fresh` (all eligible).
  Cached scores for band context only.
- Per batch: ≥2 fresh independent reviewer subagents, neither author nor coordinator.
  Send all slides in band order with heading and Summary (`storytelling.md` "Deck inventory").
  Never mix bands. Split only above ~25 slides.
- Report stable reviewer handles: a GitHub handle for a person, `agent:<reviewer-name>@<run-uuid>`
  for a reviewer subagent (journal run UUID, distinct names). Author = GitHub account accountable
  for the deck. Unknown author/reviewer identity → block independence gate.
- Supply only `story-rank.md` §Rubric and §Flags, audience, calibration anchors, compact inputs.
  No source, full guide or transcript.
- Independent JSON arrays of `{ id, scores, why, fix }`. Resolve disagreements against rubric
  and renders: compare the visible states against the specific scoring anchor,
  and record one adjudicated score and rationale per slide. If the render or
  anchor doesn't resolve it, get another independent reading. Don't average,
  mechanically take the per-key minimum, or duplicate rows.
- For records with `images` (including titles and headers), also supply the
  [image rubric and evidence](image-quality.md). Include one `imageReviews`
  entry per ID in the slide's JSON object. Check all uses, including intermediate
  steps. Use current `--records` for `score --store`; a standalone `total`
  without records cannot establish coverage. Do not publish review artifacts.

### 4. Rank

Combine the adjudicated rows into one `scores.json` array, then:

```bash
rank.mjs rank --records records.json --scores scores.json --summary --require-ranks --json out.json
```

- Omit `--scores` if all are cached. Validates scores, merges current cached scores and saves all scored rows worst first, including title and headers.
- After batched storage, `rank --records records.json --summary` rechecks fingerprints and rubric
  against the same extract. No new browser pass. Exclude unresolved records, missing or mismatched
  fingerprints, rubric mismatches and still-switch cap violations. Incomplete extracts affect `missing` and liveness.
- `signals --fresh` excludes prior Ranks with a new review-set ID per extraction.
  `store` and `score --store --records` persist that ID across review batches. Conflicting scores
  for one slide and review set fail. Fresh reviews supplied to `rank` via `--scores` take precedence.
- Stdout: `ranked,min,median,below,belowTarget,targetCount,targetRequired,targetShare,distributionPass,boringnessFailures,missing,liveness,path`.
  Exclude frozen. `below` lists ids below 70; `belowTarget` lists all ids below 85.
  `targetCount` = 85+ count; `targetRequired` = 80% rounded up; `targetShare` = fraction 0–1;
  `distributionPass` = share met. `boringnessFailures` >1. `missing` = unscored ids including
  missing extracts. `--require-ranks` keeps report; nonzero on floor, distribution, boringness
  or missing-rank failure. `--summary` alone is diagnostic. Add `--verify-current` to recheck
  records against current source and slide metadata; each supplied score must include its
  record's `fingerprint`.
- Always report [liveness](story-rank.md#deck-liveness) from current full extract, even cached.
  `liveness.pass` false → revise quiet stretches, re-extract. Score-free blocking check:
  `rank.mjs liveness --extract extract.json --slides slides.md` (nonzero on failure).
  `--metaphors .cracktro-work/metaphors.json` exempts justified still bands. Fix remaining `inertBands`.
- Unscored content records still fail validation. Omit `--summary` for a table; use `--worst N` separately for eligible remake candidates.

Report the author, ≥2 distinct independent reviewers and full audited SHA from the integrated
bundle. Generate and verify liveness for the same extract and revision; supply the same
`--metaphors FILE` to both commands when applicable.

```bash
rank.mjs liveness --extract extract.json --slides slides.md --revision "$REVISION" > liveness.json
rank.mjs rank --records records.json --scores scores.json --summary --require-ranks \
  --report --revision "$REVISION" --author "$AUTHOR_HANDLE" \
  --reviewers "$REVIEWER_ONE,$REVIEWER_TWO" --liveness liveness.json > rank-report.json
```

`rank --summary --report` rejects insufficient or duplicate reviewers, malformed `agent:` handles, author
self-review, invalid revisions and mismatched liveness. Attach `rank-report.json` and `liveness.json`, not just `--summary`.

### 5. Confirm

- Bottom 1.5×N + anchors → `CracktroRank.shoot([ids])`, poll `state()`. No canvas screenshots.
  `controller.capture()` uses PDF path (`pdf.js` beside `runtime.js`); POSTs final 1920×1080
  JPEG to `$TMPDIR/rank/<id>.jpg` (~1 s/slide).
- `result()` → `{ saved, indeterminate }`. Indeterminate → no JPEG. Capture after visible build end
  or request author `still()`.
- Batch paths to same band reviewers. Render contradicts text → replace corrected scores,
  never duplicate. Rerun step 4.

#### Finale gate

Find actual last slide in presentation order from current full extract. Match ID in
score-ordered `--json` rows. Always inspect rendered final frame: central takeaway,
one punchy message, one memorable visual.

Require a current Story Rank of **90/100 or higher** on that slide. A missing,
stale or lower rank blocks deck completion even if `--require-ranks` passes.
Respect shared [budget](#bounded-refinement) and frozen locks. Still below 90 → unmet.
Report finale ID and score with deck results.

### 6. Select

Take N worst `slide` rows, ≤3 lowest per band. Record skipped ids; fill from other bands.
[Band arc pass](story-rank-remake.md#band-arc-pass) lifts cap.

### 7. Store

```bash
rank.mjs store --records records.json --scores scores.json
```

- Coordinator only. Require post-merge extract and judgments; never pre-merge scores.
- Writes final `#### Rank` per fresh slide, revalidates `slides.md`. In indexed decks,
  `store` and `score --store` end each updated `slides/<id>.md` with one newline,
  not the blank separator used between inline slides. Commit alongside ranking
  or remake. Rank-only → no voice rebuild.
- Before final handoff, rerun `rank --records records.json --summary --require-ranks`
  against the stored ranks **without `--scores`**. Compare unique ranked IDs with the
  current non-frozen slide list: overlapping review batches can hide omissions.
  Check liveness and the finale separately. Keep ranks in authoring sources, not public exports.

## `#### Rank` field

Written by `store` or `score --store`, one `key: value` line each, in this order:

```markdown
#### Rank

total: 71.2
scores: thesis 2, arc 2, focus 2, encoding 2, evidence 1, voice 2, memorability 2
fingerprint: 3f9c0a1b2d4e
review: 7a2bb5d1-1b91-4a14-9f22-09e22fa9fc14
rubric: 1
ranked: 2026-12-06
why: One-line reason for the weakest criterion.
fix: Recipe, archetype or technique to apply, plus a new action title.
```

- `scores`: every criterion (`evidence -` if null). `rank` recomputes `total`.
  `rubric`: judged version. Optional `review` binds `signals --fresh` record set; `why`, `fix` optional.
- `build/slides.js` rejects unknown keys/criteria, scores outside 0–3, malformed fingerprint,
  rubric or date, nonfinal Rank.
- Optional `#### Evidence` (`staleness.md`) before Rank. No fingerprint or rank effect.
