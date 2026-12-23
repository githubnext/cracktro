# Story rank: procedure

Extract, judge, rank, confirm, select and store. The rubric and flags are in [story-rank.md](story-rank.md#rubric-03-each); its shared rules apply.

## Tools (`story/`)

| File | Role |
|---|---|
| `rank-extract.js` | Page-side extractor and capturer (`window.CracktroRank`; tests `rank-extract.test.mjs`). Needs a runtime with `controller.capture()` and `controller.motionState()`; otherwise it stops and asks for an update (`update.md`) |
| `receive.mjs` | Loopback receiver that saves what the page POSTs |
| `rank.mjs` | `signals`, `locate`, `total`, `score`, `rank`, `store` CLI (tests `rank.test.mjs`) |
| `rank.mjs image --review FILE` | [Grade a rendered image review](image-quality.md), independently of the slide total |
| `rank.mjs adventure --review FILE`, `timeline.mjs FILE` | [Role fitness, band gaps, journey review and pacing](adventure-profile.md); private, not cached slide totals |
| `merge-slides.mjs` | Slide-by-slide `slides.md` merge for child branches ([story-rank-remake.md](story-rank-remake.md#parallel-sessions)) |
| `build/rank.js` | Rubric criteria, `RUBRIC` version, `#### Rank` field parser |

## Stored ranks (mandatory)

Judged scores live in each slide's agent-only `#### Rank` field in `slides.md` (never published), so a slide is judged again only when it changed.

- `fingerprint` hashes the slide's `deck.js` block (split deck: `deck/<id>.js`'s `CracktroDeck.slide({ … })` block), Heading, Notes, Summary, Captions, Visualization and its own citations and resolved records. Citation order and `display` are excluded, as is rendered text, which varies between runs on animated slides.
- Block resolution: static `CracktroDeck.slide({ … })` registrations (including compact formatting), or the outermost `{ … }` / bare `out.push({ … });` block that declares its `id:` literal; otherwise its method source, or its kicker text for slides built by a runtime helper such as `aw.concept`. Duplicate IDs are unresolved and cannot be cached. `locate` reports the file, ID and expected registration form when static source cannot be resolved.
- `signals` marks a record `cached` when the stored fingerprint matches, `rubric` equals `RUBRIC` in `build/rank.js`, the block resolved and a `still-switch` record's stored `encoding` is at most 1, then prints the ids left to judge. `rank` reuses stored scores of cached slides that `scores.json` omits; `store` writes fresh scores back.
- A remake changes the slide's code or fields, so its Rank goes stale by itself.
- For registered images, `signals` checks the rendered IDs against `images.json`.
  The fingerprint includes the manifest entries for those IDs, not unrelated art.
- Never edit a Rank field by hand; rerun `store` or `score --store`.
- After changing the rubric (criteria, weights or anchors), bump `RUBRIC` so every older Rank goes stale.
- Never cached: a slide whose id, methods and kicker match no single block (`deck block not found`).
- Not hashed: shared top-level helpers outside slide blocks (`repoWidget`, `kpi`). After editing one, judge its calling slides again.

## Read-only total

Print one slide's weighted 0–100 total without changing `slides.md`:

```bash
node <skill-dir>/story/rank.mjs total <slide-id> --scores "$TMPDIR/slide-scores.json"
```

- The JSON is an array of `{ "id": "...", "scores": { ... } }` entries, as in `scores.json`; a single `{ "id", "scores", "why" }` object is also accepted. The expected shape is `[{ "id": "slide-id", "scores": { "thesis": 2, "arc": 2, "focus": 2, "encoding": 2, "evidence": 1, "voice": 2, "memorability": 2 }, "why": "one-line reason" }]`; rubric values are validated.
- Without `--scores`, prints the total from the stored Rank (or reports none).
- `--slides` is for a deck without a discoverable layout; read only when using a stored Rank.

## Record one review

Pipe the independent reviewer's JSON directly into `score` to save and total one slide. Only the coordinator adds `--store`, after reviewing the merged slide:

```bash
printf '%s\n' "$REVIEW_JSON" | node "$SKILL_DIR/story/rank.mjs" score "$SLIDE_ID" --scores - --store --records "$RECORDS"
```

- `score` reads stdin by default, or use `--scores FILE`. `--scores -` also works with `total`, `rank` and `store`.
- Use the single object or array above. `score` validates the review before writing, saves just the requested entry as a one-element array in `.cracktro-work/rank/<slide-id>.json` under the nearest layout root (otherwise the working directory), and prints only the numeric total. Never commit or force-add this scratch file.
- Without `--store`, no deck is needed or changed. With `--store`, the command also updates the slide's `#### Rank`. Pass `--records FILE` to use the fingerprint and flags from the merged deck's current `signals` output; only then can `score` enforce the `still-switch` [encoding cap](story-rank.md#rubric-03-each). Otherwise the CLI fingerprints the slide fields and its unique `id:` block in the configured deck. For helper-built slides without a unique block, supply `--records`. `--slides FILE`, `--deck FILE` and `--date YYYY-MM-DD` override the defaults.
- `score` validates the shape and computes a total; it does not establish that an independent review or full-motion extract occurred. Its output, stored Rank fields and `story/check.mjs --no-rank` are not proof that the rank gate passed.

## Procedure

The Rank runner does browser work and keeps full records and captures on disk. For the initial rank and after every integrated merge or fix, use `verify/integrated.mjs` as documented in `child-sessions-review.md` §Integrated revision verification, with the full SHA, changed slide IDs and required host checks. Use §Visual handoff: reviewers inspect files; the coordinator gets text only. The coordinator keeps merge and gate decisions and is the only session that stores ranks.

Never invent scores, reuse another slide's scores or tune scores to meet a target, or replace independent rendered review with source-only judgment. If the required browser, captures, extract or independent reviewer is unavailable, report the rank gate blocked and name the missing evidence; do not store or report unverified scores as passing. If earlier scores lack that evidence, re-extract and independently rejudge with `signals --fresh` before relying on them.

An explicitly requested minimum above 85 is an acceptance threshold for the requested slides, not an instruction to assign that score. Check those ranked rows in the same pass as the full-deck and finale gates; do not start a separate retry loop.

**Story Rank target: 85/100; distribution: at least 80% of ranked slides. Hard floor: 70/100.**
Include titles and band headers in the distribution. Any slide below 85 is a target miss; no more
than 20% may be below target, and none may be below 70. [Boringness](story-rank.md#rubric-03-each)
above 1/3 remains a separate failure even when the score distribution passes.

- Judge any new title or header explicitly in step 3 (the `judge:` list omits them), and use `rank --all` in step 4.
- Review the rendered slide, revise any slide below 70 and enough slides below 85 to meet the 80% target share; re-extract and re-rank before storing the passing scores.
- The final slide must also pass the [finale gate](#finale-gate).
- Missing or stale scores do not pass. Step 6 worst-slide selection is for remake passes, not new slides.

### Bounded refinement

1. Establish a baseline with current independent reviews. Prioritize hard-floor and boringness failures,
   the finale and user-requested minimums, then enough below-target slides to close the 85+ distribution gap.
   Below-target slides in the allowed minority do not need a remake solely because they scored below 85.
   Missing or stale evidence is a review blocker, not a low score to optimize.
2. Allow **at most three refinement rounds per generation run after the baseline**, shared by all slides
   and gates. A round starts when you dispatch a batch of fixes; targeted fixes, full remakes and attempts
   that cannot be integrated or reviewed all count. Integrate the accepted changes, extract the full
   current deck and get independent review before another round. Re-extraction for a technical error
   does not authorize another edit. Never reset the count on a new SHA, reviewer, phase or gate.
3. If a still-failing slide does not exceed its best independently reviewed total in the run after an edit,
   or the same qualitative gate (boringness or liveness) still fails, make its next attempt a **concept reset**, not another polish
   pass. Compare the same rubric and keep factual claims, evidence and slide role intact. Sketch alternatives
   with a different primary visual encoding **and** different reveal or audience action. For example, replace
   a three-card finale with one report that changes visibly as each caveat lands. Record the old and new
   concepts; a new title, animation or layout alone is not a reset.
4. Require the journal to accept the `started` event before dispatching any edits. If it rejects a
   batch, change the approach or omit the stopped slide, not the run UUID. Stop when the gates pass,
   evidence is unavailable, or the budget is spent. If the concept reset also
   stalls, stop refining that slide even if other slides still have a round left. Keep the latest version
   that passed build and factual checks, mark any unresolved gate **incomplete** (or **blocked** if evidence
   is missing), and give the user a concrete next concept or decision. Only the user can authorize a new
   refinement run. Do not lower a threshold or block an otherwise valid Pages build over Rank.

### Generation report

At kickoff create a random run UUID (`uuidgen`) and append a `discovery` event to the deck's
tracked `.github/cracktro-generation.jsonl`. Append a verdict for every phase and Rank round,
including on early stops. Use `generation-log.mjs` as the only writer so private values cannot
accidentally enter Git:

```bash
node <skill-dir>/story/generation-log.mjs --deck "$DECK_ROOT" < event.json
```

Each input is one object with `run` (the same UUID for the whole run), `phase`
(`discovery`, `synthesis`, `story`, `design`, `production`, `integration`, `verification`,
`rank`, `pages-staging`, `publishing`, `completion`), and `status` (`started`, `passed`, `incomplete`,
`blocked`, `skipped`). Supply `revision` (full audited SHA, when applicable) and `reason`
(`missing-evidence`, `gate-miss`, `stalled`, `budget-exhausted`, `check-failed`, `not-requested`,
or `not-applicable`) when known. Record skipped phases rather than calling them passed.

Rank events also require `round`: record the baseline verdict as `0`, then append `started`
before dispatching round `1`, `2`, or `3` and its verdict afterward. Optional `rank` fields are
`min`, `median`, `ranked`, `targetCount`, `targetRequired`, `liveness` (boolean when known),
and `slides`. Each slide entry has a one-based `position` in the presentation order at that
revision. `slot` is the slide's stable numeric ID within the run (its baseline position, defaulting
to `position`); keep it unchanged if the slide moves. On round starts, list every attempted slide
with its `approach` (`targeted`, `remake`, `concept-reset`) and no scores or criteria. In the baseline
verdict, list each known candidate with its current `score` and blocking `criteria`. On a reviewed
round verdict, include a score and criteria for every attempted slide. Use `[]` for a slide with no
blocking criteria. Recognized criteria are `floor`, `target`, `boringness`, `finale`,
`requested-minimum`, `liveness`, `missing`, and `stale`. Omit unknown measurements and record a `blocked` verdict when evidence is
missing. The log enforces round limits and stalled-slide transitions from the recorded results;
it cannot verify that a proposed concept is genuinely different or that reviews are independent.
For a retrospective audit without a complete
transaction history, use a separate run and record only the phases and baseline you actually
audited. Do not reconstruct fictitious starts, verdicts or scores.

Only the coordinator appends and commits the journal; children return structured observations
instead of writing competing copies. Share the journal's repo-relative path, run UUID and a
reachable checkpoint ref in child briefs. For isolated worktrees, fetch the coordinator ref
and read `git show <checkpoint-ref>:<deck-relative-path>/.github/cracktro-generation.jsonl`;
use the repository-root path for root decks. Update that ref through normal authorized Git
sharing before a child needs a newer checkpoint. Do not rely on parent-local artifact paths
or rewrite old lines. Append a correction if needed. No titles, slide IDs, prompts, source
URLs, audience details, user/reviewer identities, raw errors, absolute paths or captures go
into the journal. Keep the checkpoint in the deck repository only.

Generate or update the user-facing `generation-report.md` in the session artifacts from
the journal and private evidence. Keep that Markdown out of Git and Pages. Audit and, for
paper decks, run `paper/finish.mjs` against the clean deck revision **before** committing
its final verdict event; record the audited SHA, not the later journal-only commit.
Adding the journal does not change the paper input fingerprint.

- **Current result:** revision, overall completion, preview or Pages status separately, and who needs to
  act next. Do not claim deployment from a successful local staging run.
- **Rank:** baseline and each round's revision, slide IDs, before/after scores and failed criteria, attempted
  concepts, and why refinement stopped. Link or name the current `rank-report.json` and `liveness.json`
  when available. Include minimum, median, 85+ count/required and share, below-floor and below-target IDs,
  boringness failures, missing or stale IDs, liveness and finale ID/score, and any requested minimums.
  Label old rounds as historical; use `unknown` when current evidence is absent.
- **Intervention:** list the unresolved gates and the concrete next move per blocking slide or missing
  check. Give the user the report path even when publishing proceeds. The generation report is not finish
  evidence and does not go into the Pages artifact.

### 1. Extract

Capture what each slide shows at its first step and at its final frame.

Headless (served deck URL and an existing Playwright install and browser; installs nothing). Forces `?motion=1`, emulates `prefers-reduced-motion: no-preference`; cannot capture or judge:

```bash
node <skill-dir>/story/rank.mjs signals --url "$DECK_URL" --out "$TMPDIR/rank/records.json"
```

Browser (needed for final-frame captures and scoring). From the repository root, with the layout's serve root:

```bash
node <skill-dir>/serve.mjs --port 0                                        # run async, attached
node <skill-dir>/story/receive.mjs --dir "$TMPDIR/rank" --port <rx>          # run async, attached
```

- `<rx>` is a free local port (default 4330). Only serve files safe to expose to local clients.
- Open the preview URL with `?motion=1` in a dedicated ranking tab; remove any `motion=` from the URL hash (it wins over the query).
- **Full motion (mandatory):** `CracktroDeck.deck().motionState().reduced` must be `false`, or reduced-motion slides score as `static` and their steps cannot be checked for [step motion](story-rank.md#step-motion).
  - `source: "deck"`: reload with `?motion=1`.
  - `source: "system"`: `motion=1` cannot override it. Turn the setting off for the ranking browser or emulate `prefers-reduced-motion: no-preference` for that tab (CDP `Emulation.setEmulatedMedia`); never the viewer's own browser.
  - Never toggle the deck's animations (Q, `controller.motion`): that persists the viewer's preference.
  - The extractor refuses reduced motion, records motion state per record and stops if it changes mid-run. `CracktroRank.start({ accessibility: true })` extracts reduced variants for a separate accessibility check, records `motion.accessibility` and leaves `stepMotion` unjudged; `signals` rejects that extract, even under full motion.
- The integrated verifier loads the installed `story/rank-extract.js` as an external script from reviewed source. Do not pass JavaScript text through browser-driver APIs or inject inline scripts.
- In the page, keep each call short; poll, never block:

```js
CracktroDeck.deck().motionState(); // { reduced: false, ... } or fix it first
CracktroRank.start();   // options: { settle, step, maxSteps, cap, only: [ids], accessibility }
CracktroRank.state();   // poll until done (about 2 s per slide)
fetch("http://127.0.0.1:<rx>/extract.json", { method: "POST", body: JSON.stringify(CracktroRank.result()) });
```

- Always POST the extract (a few hundred KB) to the receiver (`$TMPDIR/rank/extract.json`); never route it through the agent's context.
- `text.first` is the slide entered forwards. `text.last`, `numbers` and `words.last` come from `controller.capture()`, the PDF final-frame path (every step taken, timed autoplay run out, looping or clock-driven slides held at `still()`).
- Each record's `final` is `still`, `steps` or `indeterminate` (a `tick()` without `still()`, or steps that never run out); `signals` flags the last `unverified-final`.

### 2. Signals

```bash
node <skill-dir>/story/rank.mjs signals --extract $TMPDIR/rank/extract.json --out $TMPDIR/rank/records.json [--fresh]
```

- Joins each slide with its `slides.md` Summary, Captions, Visualization and stored Rank; marks band headers, the title slide and exempt definition slides (`kind`); fingerprints; sets `cached` (never with `--fresh`); adds flags; prints `judge: <ids>`.
- Exits 1 on an extract without motion and final-frame state (older extractor or runtime) or taken under reduced motion or for an accessibility review: re-extract.
- Stored ranks judged before this check may come from reduced-motion or mid-animation text: run one `--fresh` pass (and `store`) to set a verified baseline.

### 3. Judge

- Judge every `kind: "slide"` record on the `judge:` line (all with `--fresh`, used when asked to rerank). Give cached slides' stored scores to the reviewer only as band context.
- Bands are separate (`storytelling.md` "Deck inventory"): use at least two fresh, independent reviewer subagents for each batch, all slides in band order with heading and Summary. Neither reviewer may be the deck author or ranking coordinator. Split only bands above about 25 slides; never mix bands.
- Record each reviewer's stable identity or handle in the final report. If the author or reviewer identities cannot be established, the independent-review gate is blocked.
- Give each reviewer only `story-rank.md` §Rubric and §Flags, the audience, calibration anchors and compact judging inputs (no source, full guide or transcript).
- Each reviewer independently returns a JSON array of `{ id, scores, why, fix }`. Reconcile disagreements against the rubric and rendered evidence; do not average scores or concatenate duplicate slide entries.
- For records with `images` (including titles and headers), also supply the
  [image rubric and evidence](image-quality.md). Include one `imageReviews`
  entry per ID in the slide's JSON object. Check all uses, including intermediate
  steps. Use current `--records` for `score --store`; a standalone `total`
  without records cannot establish coverage. Do not publish review artifacts.

### 4. Rank

Concatenate the returned arrays into `scores.json`, then:

```bash
rank.mjs rank --records records.json --scores scores.json --summary --require-ranks --json out.json
```

- Omit `--scores` if all are cached. Validates scores, merges current cached scores and saves all scored rows worst first, including title and headers.
- `signals` records are a snapshot of the extract. After storing reviews in separate batches, `rank --records records.json --summary` rechecks each stored Rank against that record's fingerprint and the current rubric, so the final summary does not need another browser extraction. Unresolved records, missing fingerprints, rubric mismatches and scores that violate the still-switch cap are not reused; incomplete extracts remain visible in `missing` and liveness.
- `signals --fresh` ignores any Rank already stored when the extract was processed and gives the records a fresh review-set ID. `store` and `score --store --records` persist that ID with the new Rank, allowing the final summary to use reviews stored in separate batches without re-extracting. A later fresh extraction has a different ID, so old scores remain excluded. Conflicting scores for the same slide and review-set ID are rejected. When fresh reviews replace prior Ranks, passing the new reviews to `rank` with `--scores` still takes precedence.
- Stdout includes `ranked,min,median,below,belowTarget,targetCount,targetRequired,targetShare,distributionPass,boringnessFailures,missing,liveness,path` for valid input. Statistics exclude frozen slides. `below` lists ids below 70; `belowTarget` lists all ids below 85, including those in `below`. `targetCount` counts scores at or above 85, `targetRequired` is 80% rounded up, `targetShare` is the actual share as a 0–1 fraction, and `distributionPass` reports whether the target share is met. `boringnessFailures` lists scores with boringness above 1. `missing` lists unscored non-frozen slide-list ids, including missing extracts. `--require-ranks` preserves the report and exits nonzero for any below-floor, distribution, boringness or missing-rank failure. A plain `--summary` is diagnostic, not a completion check.
- Report [deck liveness](story-rank.md#deck-liveness) from a full, current extract, even with cached scores. If `liveness.pass` is false, revise quiet stretches and re-extract before declaring the deck complete. For a blocking liveness-only check, use `rank.mjs liveness --extract extract.json --slides slides.md`; unlike `rank --summary`, it does not need scores and exits nonzero when liveness fails. Pass `--metaphors .cracktro-work/metaphors.json` so justified still bands are exempt from the band gate; revise every other entry in `inertBands`.
- Unscored content records still fail validation. Omit `--summary` for a table; use `--worst N` separately for eligible remake candidates.

The final report must identify the deck author, at least two independent reviewers,
and the full audited commit SHA. Take the SHA from the revision-bound integrated
verification bundle. Generate and attach the liveness JSON for that same extract,
revision and metaphor pass, then let `rank --summary --report` verify it rather than
copying motion counts by hand. If using a metaphor pass, pass the same
`--metaphors FILE` to both commands.

```bash
rank.mjs liveness --extract extract.json --slides slides.md --revision "$REVISION" > liveness.json
rank.mjs rank --records records.json --scores scores.json --summary --require-ranks \
  --report --revision "$REVISION" --author "$AUTHOR_HANDLE" \
  --reviewers "$REVIEWER_ONE,$REVIEWER_TWO" --liveness liveness.json > rank-report.json
```

`--report` rejects fewer than two distinct reviewer handles, a reviewer matching
the author, an invalid revision, or liveness JSON that differs from the computed
summary. Its JSON output contains the revision, author, reviewer handles and the
verified liveness object; attach `rank-report.json` and `liveness.json`. A
plain `--summary` remains diagnostic and is not a complete review report.

### 5. Confirm

- Capture the final frame of the bottom 1.5×N and the anchors with `CracktroRank.shoot([ids])` (poll `state()`), not canvas screenshots. It uses `controller.capture()` like PDF export (theme background, grid, red wash; `pdf.js` lazy-loaded beside `runtime.js`) and POSTs a 1920×1080 JPEG to `$TMPDIR/rank/<id>.jpg` (about 1 s per slide, no stale or mid-transition frames).
- `result()` is then `{ saved, indeterminate }`. A slide without a known final frame gets no JPEG; the runner captures it once its build visibly ends, or asks its author for a `still()`.
- Return the paths to the same band reviewers in batches (not a new session per image). They return corrected scores where rendering contradicts the text.
- Replace affected rows (never append duplicates), then rerun step 4.

#### Finale gate

Identify the actual last slide in presentation order from the full, current
extract. Look up its ID in the ranked `--json` rows (which are ordered by score).
Inspect its rendered final frame even if it is not among the lowest-scoring
slides. The deck's central takeaway should land in one punchy message and one
memorable visual.

Require a current Story Rank of **90/100 or higher** on that slide. A missing,
stale or lower rank blocks deck completion even if `--require-ranks` passes.
Use the shared [refinement budget](#bounded-refinement), including for the finale;
respect frozen slide locks. If it still misses 90 when refinement stops, the gate
remains unmet. Report the finale's ID and score with the deck results.

### 6. Select

Take the N worst `slide` rows, at most three per band. When a band holds more, keep its three lowest, take the next slide from elsewhere and record the skipped ids. A [band arc pass](story-rank-remake.md#band-arc-pass) lifts the cap.

### 7. Store

```bash
rank.mjs store --records records.json --scores scores.json
```

- Writes a `#### Rank` field (last in the section) for every freshly scored slide and revalidates `slides.md`.
- Only the ranking (coordinating) session stores, and only from an extract of the merged deck. Never store scores judged before a child's change to that slide landed.
- Commit it with the change that ranked or remade the slides. A Rank-only diff needs no voice rebuild (Captions are untouched).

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

- `scores` lists every criterion (`evidence -` when null). `total` is informational (`rank` recomputes it). `review` is an optional ID generated by `signals --fresh` and binds stored scores to that fresh record set. `rubric` is the version the scores were judged under. `why` and `fix` are optional.
- `build/slides.js` rejects unknown keys or criteria, scores outside 0–3, a malformed fingerprint, rubric or date, and a Rank that is not the section's last field.
- The optional `#### Evidence` field (`staleness.md`) precedes Rank and is independent of it: staleness never changes ranks, and the fingerprint ignores Evidence.
