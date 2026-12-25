---
keywords: Rig examples, slide orchestration, slide contracts, challenge.ts, stage timing, transcript review, readonly.mjs, critic fallback, read_cracktro_guide, list_cracktro_keywords
---

# Optional Rig programs

These programs support the coordinator, not an automatic deck pipeline. When
Rig is ready, use each applicable stage through final handoff. Don't repeat
accepted work, skip approval or replace isolated producers, browser checks or Story Rank.

| Program | JSON input | Result and stop |
|---|---|---|
| `ready.ts` | Send a nonempty string such as `probe`. | Synthetic inference only. Require `{"ready":["A","B"]}`. Use deterministic dependency checks for real tasks. |
| `paper.ts` | [Selected public PDF pages](#source-pdf-extraction) from the existing dump. | Passage and panel leads for independent inspection, never visual sign-off. |
| `pitches.ts` | `audience`, `intent`, `evidence` strings; include source IDs and limits. | Original brief plus three blind pitches in lens order. |
| `synthesis.ts` | Saved `{brief,pitches}` from `pitches.ts`. | One proposed arc and rationale, or `blocked`. Stop for [storyboard approval](../creative-direction.md#map-the-whole-adventure). |
| `story.ts` | Same brief as `pitches.ts`. | Runs both stages together instead of separate launches. |
| `draft.ts` | Direction and ready slides with assigned evidence. | One producer packet per successful ID. |
| `design.ts` | Approved packets for slides needing a visual concept or dossier beats. | Three alternatives, a recommendation and partial narrative fields, not scores. |
| `branding.ts` | Approved title, first skin and public slide summaries. | One motif and slide ID for the theme owner; no file writes. |
| `challenge.ts` | Ordered picks, copy, beats and evidence, without the designer's rationale. | Independent Editor findings before production, not Rank. |
| `repair.ts` | Rejected fields with evidence and optional numeric limits. | One replacement per slide per pass. |
| `review.ts` | Audience and ordered Rank text, captions and evidence per slide. | Advisory findings keyed by slide and evidence ID. Use the [review handoff](../child-sessions-review.md#visual-handoff) for visuals. |

## Run a selected example

Follow [Rig setup](../setup-install.md#rig-for-child-sessions) once. Work from
the private directory printed by `rig/setup.mjs`. It contains the checked
examples and routing files. Keep deck data in private JSON, never executable source.
Use the read-only guard; prompt instructions alone don't enforce this.

### Guide router

Each creative or editorial agent gets a stage-specific system message from
`guidance.ts` with a primary excerpt and a topic index. For example, a designer
starts with metaphor mechanics and can call `read_cracktro_guide` with
`{"topic":"interaction"}` to match an action to the audience's question.
Pitches and synthesis use story craft and adventure planning; drafts and repairs
use beats, copy and captions; challenge and review use visual and editorial tests.
Check a targeted rule for unfamiliar mechanics, visual comparisons or editorial
flags not covered by the excerpt. Reuse answers instead of repeating lookups.
Guidance is not evidence and doesn't replace independent browser review or Rank.

`guides.mjs` selects exact Markdown headings from the skill version copied at setup.
Add topics there and route them in `guidance.ts`; rerun setup after guide changes.
Missing sections fail setup. **Grep first for a specific rule, term or flag**:
use `{"grep":"zero-based bars"}` for bar scales or `{"grep":"still-switch"}`
for a motion flag. Use `{"topic":"charts"}` instead for broader design advice.
Supply exactly one mode per call. Grep searches the setup
snapshot of keyword-tagged Markdown guides, including nested guides, like
`grep -Fi` (literal, case-insensitive). Use a single phrase of 1–120 characters.
Results show up to ten matches with relative file, line number and a short excerpt.
Narrow broad queries. If nothing matches, shorten the phrase or try a synonym.
Neither mode accepts file paths to open, shell commands or URLs.
When you don't know the vocabulary, call `list_cracktro_keywords` with
`{"filter":"motion"}` to find filenames or keywords containing that text
(case-insensitive), or `{}` for every instruction file and its keywords.
Pick a term and grep it with `read_cracktro_guide`. The guard logs only the
topic, `grep` or `keywords` to stderr, never queries, filters or excerpts.
Inline primary excerpts don't generate calls.

For Rig 0.1.13 with Copilot SDK 2.0.15, `--import ./readonly.mjs` overrides
session creation in this Node process only. It allows only the registered
guide reader and keyword index, excludes built-in and MCP tools and denies permission requests.
The probe has no tools. The guard sets low effort for the
`ready.ts` probe and high effort for the other bundled programs. Keep the
preload for both stdio and SDK endpoints. It does not sandbox TypeScript or
control other engines. Use only reviewed programs. If the guard cannot be
applied, stop Rig and use host delegation.

Keep each launch's stderr privately. On normal process exit, `Rig stage:` JSON
reports the program, elapsed milliseconds since preload, exit code, target effort
and SDK session creation attempts by requested model. These are not billed calls,
credits or confirmed effort. Check workflow results for retries and blocked IDs;
an exit code alone is not approval. Bootstrap reports `probeElapsedMs` separately
(zero on reuse). Missing diagnostics mean unknown, not zero.

### Model discovery

Run `node rig/models.mjs` once before the probe, not once per task. It uses
the configured Copilot SDK endpoint or local stdio. It filters the preferred
IDs in `story/model-routing.mjs` by advertised effort and policy, then tries
the level's fallback list if needed. `env.sh` contains only role choices and
comments, never credentials. `routes.mjs` reads those values as data without
executing shell code. Keep the same account and transport for the run.

Follow the [coordinator's routing and output budget guidance](../child-sessions-coordinate.md#model-and-reasoning).
Request compact typed results, not reasoning traces.
If a batch risks truncation, split by ID, retain necessary comparison context
and check coverage before combining results. A missing result is not a clean
review or proof of truncation. Check the stop reason when available.

For [host or experiment pins](../child-sessions-coordinate.md#model-and-reasoning),
set `CRACKTRO_RIG_LAYOUT_SCOUT`, `CRACKTRO_RIG_STORY_PITCHER`,
`CRACKTRO_RIG_STORY_ARCHITECT`, `CRACKTRO_RIG_METAPHOR_SCOUT`,
`CRACKTRO_RIG_SLIDE_PRODUCER` (draft and repair), `CRACKTRO_RIG_THEME_DESIGNER` or `CRACKTRO_RIG_EDITOR`
**before discovery**. Overrides must be advertised and effort-compatible.
Slide drafts use the first compatible producer model and reserve the next
distinct choice for one retry. A single explicit producer pin disables that
substitution. Repair calls use only the primary producer model.
Challenge uses the first compatible Editor model and reserves the next
distinct choice if available. A single Editor pin disables substitution; use two comma-separated
IDs to pin the primary and alternate. Transcript review uses the primary.
Use comma-separated IDs for the three independent pitchers, including a
third distinct supported planning model when available. Otherwise the two
catalog choices rotate. Record substitutions and any reduced diversity.
Don't run a second pitch round just to change the routing log.

The commands below use local stdio. Only repeat lint and typecheck after
editing the scratch programs:

```sh
node node_modules/rig/eslint/lint.js rig
node node_modules/rig/node_modules/typescript/bin/tsc -p tsconfig.json
```

### Source PDF extraction

For the [paper researcher](../paper/SKILL.md), only on public material cleared
for model use. Keep local and private papers offline. Use the same private
[PDF.js dump](../paper/dump.md), not deck export. From `RIG_WORK` after
discovery (`CRACKTRO_RIG_EVIDENCE_RESEARCHER`):

```sh
node rig/paper-packet.mjs "$scratch/paper" 2 3 > pages.json &&
node --import ./readonly.mjs node_modules/rig/run.ts rig/paper.ts --server < pages.json > leads.json
```

Select 1–4 ascending one-based PDF pages per packet (48 KiB total, up to 32
crops/page). The helper checks the PDF digest and sends native text, warning
counts, captions, crop IDs and table hints, not filenames, URLs from discovery,
images or OCR files. Split oversized selections; inspect scans, warnings,
missing replies and `blocked` pages manually. Never truncate or silently skip.

Check `sourceDigest` against the pinned index. `findings` quote native text;
matching a substring proves neither reading order nor the interpretation.
`figures` covers indexed crops, including tables and unresolved regions, not
necessarily every figure. Compare each with the original, page, caption and
marks. Reconcile across packets, assign unique dossier evidence IDs and remap
panel `evidence` before synthesis. Never use `leads.json` as the research
report or final inventory.

### Independent pitches and synthesis

Use separate runs to preserve the pitches if synthesis fails. Supply the approved
research brief in `brief.json`; do not include a preferred thesis or draft arc.

```sh
node --import ./readonly.mjs node_modules/rig/run.ts rig/pitches.ts --server < brief.json > pitches.json
```

Check audience journey, mechanics and surprise/tradeoff in that order.
Missing or incomplete pitches appear as `null` before synthesis. Replace
only `null` slots with independent pitches for the missing lenses using the same
brief. Keep model IDs, author names and routing logs out of the packet.

```sh
node --import ./readonly.mjs node_modules/rig/run.ts rig/synthesis.ts --server < pitches.json > proposal.json
```

Inspect `blocked` even on exit zero. A blank hook, thesis, question, evidence ID,
payoff, caveat or rationale triggers one architect-only correction (`retried: true`).
An empty caveat list is valid. If still incomplete, keep the pitches and resolve
the arc with the host. On a missing reply retry only synthesis with the saved
packet. Never run `story.ts` in addition to the separate stages.

### Branding after theme approval

For a new deck with unsettled branding, have the theme owner save `branding.json`
in `RIG_WORK`. Use approved public text only; include short candidate summaries
that can stand alone as the share description. Use the default skin's colors.

```json
{"title":"Where did the tokens go?","theme":{"direction":"Compare two traces","base":"#09141f","accent":"#72f5ce"},"slides":[{"id":"gap","summary":"Compare token use alongside task outcomes."}]}
```

From `RIG_WORK`, even with `thumbnailGeneration: off`:

```sh
node --import ./readonly.mjs node_modules/rig/run.ts rig/branding.ts --server < branding.json > choice.json
```

Review `{slideId,motif}` (`trace`, `bars`, `fork` or `orbit`) against the same
packet. If no mark fits, use the [manual favicon procedure](../default-deck-theme.md#favicon).
After scaffold, serialize with shell edits. From the host root, with `SKILL_DIR`
pointing to the installed Cracktro skill (not the private Rig copy):

```sh
node "$SKILL_DIR/rig/apply-branding.mjs" "$RIG_WORK/branding.json" "$RIG_WORK/choice.json"
```

Check the changed files. The host updates static description and OG/Twitter copy
(layout `social-title` and `social-description` win), not page title or URLs.
Only missing or stock art is replaced; custom art needs manual review. Inspect
the favicon at 16 × 16. With thumbnails on and no cover, review the themed
`og.html` for fit. Follow [social publishing](../setup-layout.md#favicon-and-social-card):
set real image alt text for publishing, never infer URLs, and run
`verify/social-card.mjs --write` then `verify/social-card.mjs` even when off.
Those commands own icon links, cover reuse, rendering, image tags and loader sync.

### Production and review

Keep `RIG_WORK` through final handoff. In that directory, reuse the probe's
tool restrictions and transport for every command. Use separate files per
batch and revision; the commands below illustrate one batch.

After approval, save one private `plan.json` in presentation order. Reuse the
brief's source IDs. Record the comparison direction, units, aggregation and
limits in each claim and scope. For every observation, transcribe `source`
(including locator), `sampleSize` and `window` as strings from research.
If unavailable say "sample not reported" or "period not reported"; never
guess. The helper combines these into a visible `credit` for the producer.
For comparisons, add `unit` and `denominator` to each
relevant evidence entry: state exactly which population is counted or matched,
including the benchmark boundary. Set `matched: true` only if the source
establishes that the same individual items occur in both groups. Otherwise
the gate rejects concepts declaring `requiresMatched: true`. Label proposed
tests separately from findings. Use `kind: "illustration"` for a clearly labeled
synthetic worked example, never to bypass observation credits. Before drafting,
check original figures for exact values and group sizes when prose rounds or omits them.

```json
{
  "audience": "Engineers",
  "direction": "Show the queue, then propose a test",
  "evidence": {
    "E1": {"kind":"observation","claim":"Two jobs waited","scope":"One run; cause unknown","source":"Queue log A","sampleSize":"n=8 jobs","window":"Day 1","unit":"jobs","denominator":"Jobs in this run"},
    "E2": {"kind":"proposal","claim":"Try another worker","scope":"Future test, not a measured improvement"}
  },
  "slides": [
    {"id":"wait","job":"Show the queue","evidenceIds":["E1"]},
    {"id":"test","job":"Propose a test","evidenceIds":["E2"]}
  ]
}
```

`packets.mjs` reads JSON locally without inference. Select only ready IDs
needing new copy. Stop on preparation errors; never use a stale input file.

```sh
node rig/packets.mjs draft plan.json wait test > draft-input.json &&
node --import ./readonly.mjs node_modules/rig/run.ts rig/draft.ts --server < draft-input.json > drafts.json
```

Keep evidence IDs out of public text. Assigned `E<number>` tokens fail draft
validation; duplicate headlines must be repaired before design. Write plain
text: Markdown link syntax (`](`), including stray stage directions, fails
draft and repair validation. Strict model responses must include
`revealHeadline` (null when absent). The workflow drops null before saving
so downstream packets retain their optional field.
For predictions, use `headline` for the opening question and `revealHeadline`
for the scoped answer. Keep the latter out of the seeded heading and opening
frame. Give it to the producer for the settled reveal. Existing packets without
this optional field still work; verify the last beat visibly answers the prompt.
Check `reply.copy` against `reply.slide.evidence`, including comparison
direction and causality. Inline only the approved `reply` (direction, slide
assignment and copy) in [that producer's brief](../child-sessions-coordinate.md#rig-production-handoff).
Missing, blank, placeholder (including literal `x`) or brace-damaged copy,
an embedded field separator such as `','revealHeadline':'` inside a subhead,
or fewer than two caption turns,
triggers one automatic retry for that ID only if discovery found a second
model. Count `Rig draft:` stderr lines marked `retrying` for internal retries.
Each model gets one turn. Check `Rig draft: parse` or `Rig draft: validation`
before assuming a missing reply was a transport failure.
Don't relaunch the batch. Route remaining blocked IDs to the host.

### Challenge the concept before dispatch

For new treatments, especially the finale, name only approved IDs. Include
the slide's role and any fixed visual constraints in `job`. Skip settled
designs. Use the current approved copy, not a superseded draft.

```sh
node rig/packets.mjs design drafts.json wait test > design-input.json &&
node --import ./readonly.mjs node_modules/rig/run.ts rig/design.ts --server < design-input.json > designs.json
```

Group all ready designs in presentation order; calls run in groups of four.
The cross-slide check compares selected names and metaphor phrases across
the whole invocation. It checks single-screen step or automatic controls
and matches each concept's `comparisons` to the exact evidence IDs and
denominators and units of observations only. Keep proposal and illustration
denominators in the evidence, not in measured comparisons.
Require a baseline and scale; proportional lengths
must start at `zero`. Check the actual depiction too: matching labels cannot prove
that the marks represent the right population. `reviewGeometryWith` flags
successive proportional-length picks. Compare their reveals before approval:
if both just fill bars, try a different mechanism from the saved alternatives.
Keep a shared scale when it helps comparison. Don't bind guesses to navigation keys.
`reviewDenominators: true` flags multiple denominators within a pick. Check
whether the audience should compare winners rather than magnitudes. In that
case prefer a selector to twin grids or a diagonal connector that suggests a
decline. A disclaimer alone doesn't fix the geometry.

On `blocked` with a `reason`, check the suggested `alternative` before new
inference. Reuse the retained `concepts` array in a new `reply`, set `pick` to
the approved alternative's name and write fresh `risk`, `rationale` and `narrative`
for it. Rerun packet validation and get approval before dispatch;
never attach the rejected pick's narration. Check prior batches and planned
motifs against the deck inventory. Treat name matches as review flags, not
proof of duplication.

One call per slide combines concept exploration and dossier drafting.
An incomplete typed design (such as one placeholder concept) gets one
automatic correction for that slide only. Count `Rig design: invalid proposal,
retrying` lines. A missing call or failed correction stays blocked. Conflicts
between usable designs still go to the host with their alternatives. Reject
a generic treatment that would work unchanged for another topic. Check the
recommended mechanics against the storyboard and neighboring slides. Hand
only the matching approved design to its owner. Don't repeat exploration.
Before dispatch, name the finale's decision and what visibly changes. For a
proposed experiment, connect the observed baseline to the next test without
predicting its result. Keep any stop cue readable after motion settles.

Use `reply.narrative` to fill **missing** thesis, limits and beats in the
existing dossier. Preserve approved fields, vocabulary and provenance.
Verify each beat against the actual dossier evidence IDs and rendered steps.
Never promote a proposal to measured evidence. The producer completes concept
scores, star levels and layout; the Editor owns review. Run
`node <skill-dir>/story/check.mjs ".cracktro-work/stories"` from the host
before accepting the assembled dossiers. The design packet alone isn't one.

Pass only resolved picks in plan order (including any revised beats) to a
fresh Editor call. The helper marks the last **plan** slide as the finale,
not the last slide in a partial batch.

Run the deterministic contract before the Editor; it needs no inference:

```sh
node rig/packets.mjs contract plan.json drafts.json designs.json > contract.json
```

Exit 1 lists `defects` as `{id, owner, field, defect, fix}`: `unsupported-number`
(copy figures that are neither assigned nor one difference or ratio of two
assigned figures; counts up to 10 pass), `unknown-evidence`,
`proposal-as-measurement` or `illustration-as-measurement` comparisons,
`missing-reveal`, `finale-decision` and `finale-boundary` (a proposal-only finale
without its observed baseline). `edits` holds draft copy defects in
[repair](#repair-only-rejected-fields) format, including `revealHeadline` (empty text when missing).
Send one edit per slide per pass through `packets.mjs repair`. Return
`design` defects to that slide's designer and `plan` defects to the plan. After
changing an assignment, refresh `draft.slide` from `packets.mjs draft` in plan
evidence order, recheck the copy, and update the chosen concept's comparisons
and beat references together. Then
rerun the contract. Never regenerate accepted slides. The Editor still judges meaning.

```sh
node rig/packets.mjs challenge plan.json drafts.json designs.json > challenge-input.json &&
node --import ./readonly.mjs node_modules/rig/run.ts rig/challenge.ts --server < challenge-input.json > challenges.json
```

Read `challenge-input.json` at `scenes[]` (not `slides[]`); match
the recomputed `reviewGeometryWith` and `reviewDenominators` flags to the
approved picks after any substitutions. These are inspection prompts, not
failures. For adjacent length encodings, check both scenes together: a new
name or prediction button alone doesn't distinguish two meter fills. Match
`scene.slide.id` to `challenges.json` → `issues[].id`. Adjudicate before
dispatch. Check for leaked answers, a generic
finale and misleading comparisons. Revise only affected copy or designs;
never pass a blocked alternative or treat a clean report as visual approval.
Each critic receives one scene and nearby headlines for context,
up to four in parallel. The critic writes just one `answer` string: `CLEAR`,
`UNCERTAIN`, or one `ref | defect | fix` line per finding. Ask for at most
two high-impact findings per scene, grounded in the packet. The workflow
parses the lines, derives the verdict and restores both IDs locally. Malformed
lines trigger fallback without discarding valid siblings. The saved JSON
format is unchanged. Check `reviewedIds` against the requested IDs.
Only unknown references with usable findings get one relinking pass; it cannot
rewrite findings. A literal `x` in a defect or fix is incomplete, not a clean review.
Check `blocked` before dispatch. If true, retain valid `issues`, inspect `errors`
against `assignments` and have a host critic cover missing replies and
`unresolved` findings only for `blockedIds`. Never relaunch completed scenes.
Missing replies retain their assignments. Inspect `verdicts[]` for each scene's
`id`, `verdict` and `attempts`. Only `clear` with no findings or `concerns`
with substantive findings completes a critique. For `uncertain`, missing,
inconsistent or filler replies, challenge sends the original scene to a fresh
critic on the alternate model once, without showing it the first reply.
Valid findings survive even a second opinion of `clear`. Without a usable
verdict or with unresolved references, the scene stays `uncertain` and blocked.
Transcript review still allows one in-session JSON repair.
Keep stderr with the run: `Rig challenge:` reports fallback or blocking and
the reason. Match `first assignment` to the first
numeric `ref` for that scene (number evidence entries from 1 in packet order).
`Rig editor:` reports request failures, repair turns or exhausted output errors
and response length, not raw text. Draft and Editor diagnostics include the
known schema path for missing or invalid fields when available. A missing
reply alone doesn't prove truncation.
Never guess an ID or repeat an unchanged launch. For a reversal, require both
winners to remain identifiable. A failed condition must show how to stop immediately.

### Producer receipts and integration

For a fresh deck with all scenes approved, have the shell builder seed the
slide list in an empty private directory before syncing script tags:

```sh
node "$SKILL_DIR/card/seed.mjs" challenge-input.json "$EMPTY_DIR/slides.md"
```

Use the current approved packet including any corrections. This creates a
new index and `slides/<id>.md` fragments from `scenes[]` in order. Resolve
duplicate headlines or subheads in the packet, not by cloning starter
sections. Review and transfer only to a fresh scaffold, preserving required
headers and authored work. Producers refine keywords, Reading and credits.
In `--minimal` mode keep audio unchanged; skip the synth role.

Once the shell registers each slide's group, run from the consumer root:

```sh
node "$SKILL_DIR/card/handoff.mjs" plan .cracktro-work/metaphors.json
```

Pass each returned `id` its `intervention` and `observable` in the producer
brief. Omit the file only when no band needs a simulation. The check excludes
the title, headers, definitions and frozen slides. A band with three or more
content slides needs an in-band owner or a validated `still` exemption.
This checks assignments, not runtime liveness.

Set expected chart counts in the brief, independently of browser detection.
Include the [mark animation requirement](../remake-card.md#render-and-verify)
in each chart assignment. A graph updating attributes alone won't pass.
Count custom plots too, even without a chart helper. Use one private receipt
directory per run; `finish.mjs` creates it if missing. In the producer checkout run:

```sh
node "$SKILL_DIR/card/finish.mjs" wait --story "$STORY_FILE" --receipt "$RECEIPTS" &&
node "$SKILL_DIR/card/handoff.mjs" check "$RECEIPTS" wait:1
```

In [shared checkouts](../child-sessions-handoff.md#shared-checkout-subagent-fallback)
check each private fragment first. Run finish with `--shared` only after
all writers stop and the fragments are applied. Stop on a shared shell error;
fix it once before checking siblings. Require exit zero and collect
each `ID.json` privately before merging. Receipts bind parsed slide content
(except Rank), module or monolithic JS, and slide CSS to the full-motion
chart counts. They don't certify the shell, dossier, assets or review.
Reuse current receipts. Rerun finish on changed work in the same directory:
only passing reruns replace stale receipts. If a receipt is unreadable, use
a fresh directory; never edit receipts. From the integrated root,
pass **all assigned IDs** with their expected counts, including zeros:

```sh
node "$SKILL_DIR/card/handoff.mjs" integrate "$RECEIPTS" wait:1 test:0
```

This rechecks the receipts, rejects missing Reading equivalents, synchronizes
script order and Reading, then runs consumer CI with metadata, bibliography,
lint, smoke and all-step overflow checks. Resolve blockers before independent
verification. Check source accuracy and proportional geometry in the browser.

### Review and adjudicate

After integration, use the verifier bundle's `records.json` (or fresh `rank.mjs signals`
records) for the same revision, **not** `drafts.json`. Authored IDs must match the complete
plan in order; generated band headers and definitions are skipped. The helper
includes entry, sampled step and final text, captions, motion counts, flags,
evidence control presence and grouped chart labels with explicit ARIA selection.
Use evidence to check what the slide claims, not to require every source
detail on screen. Keep qualifiers that affect the meaning of a displayed result.
The transcript retains up to 24 sampled mark boxes for change detection, not
for the Editor. Labels and selection are partial DOM hints. Check proportional
geometry, emphasis and clipping independently on settled frames at each step.
`hiddenAtEntry` flags ARIA-hidden text that may still appear in the DOM transcript.
`hiddenByStep` records each sampled step independently. Only the Editor's
entry, incoming boundary and step text replace unique matches for that frame
with `[aria-hidden]`. Repeated labels and the saved transcript stay intact.
Verify actual reveal order on screen, not from DOM order.
`pressedControls` lists visible toggle labels and their last live state, including
controls outside charts. Exercise alternatives before changing shared narration.
`buttonLabels` separates actions such as “Try again” from `liveFeedback`
(visible live regions and status text). Both sample the last live step, not
every click path. Check verdicts in the browser before flagging a wrong guess.
`diagramLabels` supplies up to six visible SVG image descriptions (240 characters
each) from the last live state. Use them to disambiguate flattened diagram text,
not as proof of rendered layout.
Verify prediction leaks on the opening frame. Compare author credits against
the registry, not just the runtime's shortened “et al.” labels.

```sh
node rig/packets.mjs review plan.json records.json > transcript.json &&
node --import ./readonly.mjs node_modules/rig/run.ts rig/review.ts --server < transcript.json > review.json
```

Check `blocked` even on exit zero. The transcript Editor returns a typed
`verdict` and `issues` array. Only `clear` with no issues or `concerns` with
findings is conclusive. Each issue has `id`, `evidenceId`, `defect` and `fix`;
quoted pipes are ordinary text. The workflow keeps valid issues if another
finding fails assignment or prose checks. Inspect `errors` and
`unresolved`; have the host cover `blockedIds` before reusing the transcript.
An unknown slide, `uncertain` or inconsistent verdict blocks the entire
requested scope. If schema repair fails, cover the requested scope on the host.
Never substitute another slide's evidence to make a finding pass.
Verify each finding against its `id` and `evidenceId`. Include the baseline
and metric behind a prediction even if a later slide reveals the answer.
Correct incomplete
source context in the plan rather than rewriting supported claims. Keep the
Editor's decisions beside that revision's transcript in `decisions.json`.
Copy the defect, mark `accepted` (needs a fix) or `dismissed`, and record why:

```json
[{"id":"wait","evidenceId":"E1","defect":"Missing scope","decision":"dismissed","reason":"The final frame specifies one run."}]
```

On the next revision, use this **instead of** a second blind review:

```sh
node rig/packets.mjs review plan.json new-records.json transcript.json decisions.json > new-transcript.json &&
node --import ./readonly.mjs node_modules/rig/run.ts rig/review.ts --server < new-transcript.json > new-review.json
```

Always supply complete ordered records. Use only a previously reviewed transcript
with adjudicated findings; otherwise run the full review. Don't hand-pick `reviewIds`.
The first pass and any audience or slide sequence change get full review.
Otherwise Rig sends slides with changed text, captions, measurements, flags or evidence
and unchanged slides with accepted defects. For the same resolved Rank fingerprint
only, it ignores isolated one-pixel fluctuations in positive sampled mark widths.
This does not relax rendered geometry checks. It includes the neighboring exit/entry
text and captions for each boundary. `reviewedIds` reports coverage; `reused: true`
means no model call was needed. Neither replaces fresh independent visual review or Rank.
Accepted defects follow edits while evidence, audience and order stay unchanged.
Verify the fix, then omit resolved items from the next decisions file. Explain
any reopened dismissal.
For a dismissal about unavailable source information (e.g. no collection date),
set `evidenceLimit: true`. It follows copy edits while the assigned evidence,
audience and order stay unchanged. Never use this for a missing on-slide qualifier.

### Repair only rejected fields

Save `edits.json` as an array with one `headline`, `revealHeadline`, `subhead` or `caption`
per rejected slide. Use the actual text. Optional `maxWords` (whitespace
separated) and `maxChars` (Unicode code points) are inclusive: under 30 words
means `maxWords: 29`. For a prediction or decision prompt with no setup or
answer, set `questionOnly: true` (one question, no extra sentences).
Use numeric literals from assigned evidence. Contract and repair checks match
“43 percent” to `43%`, not a bare `43` or “43 percentage points”. They accept
“5.2 times as many”, “5.2 times Pi’s tokens” and “the ratio is 5.2 times.”
for `5.2×`, not “5.2 times more”, a repetition count, `5.2%` or a bare `5.2`.
Skip repair when nothing was rejected.
If the editor has already approved exact wording, put it in `exactReplacement`
instead of asking a model to repeat it in `constraints`. The workflow validates
it locally and returns the replacement or a block without inference or retry.
Check the denominator separately: a supported percentage can still describe
the wrong population (runs versus distinct tasks).
Use `avoid: ["cost per turn", "5.2×"]` for exact rejected wording or answers that
must stay hidden in that field. Matching ignores case and repeated whitespace;
still check paraphrases and implied answers.
Send unclear visual decisions to the producer, not copy repair. A stalled
[concept reset](../story-rank-procedure.md#bounded-refinement) stops that slide;
report an unmet finale rather than dispatching another rewrite.

```json
[{"id":"wait","field":"headline","text":"Two jobs always wait","defect":"Only one run was observed","constraints":"Keep the count","maxWords":8}]
```

```sh
node rig/packets.mjs repair plan.json edits.json > repair-input.json &&
node --import ./readonly.mjs node_modules/rig/run.ts rig/repair.ts --server < repair-input.json > repairs.json
```

Draft, design and repair return ordered `{id,reply}` or `{id,blocked:true}` entries.
Repair retries once on the same model with the rejection reason and unchanged
limits. Remaining blocks include `reason`: `unchanged`, `invalid-copy`,
`internal-evidence-id`, `forbidden-phrase`, `question-only`, `unsupported-number`,
`word-limit` or `character-limit`. Don't widen limits automatically. Check
meaning and style before accepting; the numeric checks don't establish truth.
Reserve up to four free slots before a batch; reduce the batch size if other
work is running. Never retry accepted IDs. Check ID coverage and facts against
the original inputs. Keep results with the revision in private scratch.
