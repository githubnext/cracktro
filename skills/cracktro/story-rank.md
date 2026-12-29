---
keywords: story rank, scoring rubric, signals, flags, step motion, chart motion, --cr-tween, liveness, content denominator, finale
---

# Story rank

Rank audience-visible storytelling without dossiers; remake the N worst.
Still run stage 8 review (`story-review.md`) on remakes.

| When you need | Load |
|---|---|
| Extract, judge, rank, confirm, select and store; `rank.mjs` CLI; stored `#### Rank` field and cache; new-slide gate | [story-rank-procedure.md](story-rank-procedure.md) |
| Band arc pass; remaking selected slides; merging child branches (`merge-slides.mjs`) | [story-rank-remake.md](story-rank-remake.md) |
| To judge slides (Rank reviewer) | only §Rubric and §Flags below |

## Shared rules

Band/deck → [Adventure Profile](adventure-profile.md) on fresh renders. Never average slide totals.

- **Audience:** read and send the layout's `audience` summary and Audience section to reviewers and producers. Judge clarity, significance, evidence and complexity for those readers.
- **Acceptance:** ≥80% ranked slides at 85/100 or higher; all at least 70/100. [Boringness](#rubric-03-each) caps at 79 and fails separately. Require the [90/100 finale gate](story-rank-procedure.md#finale-gate).
- If the audience changes, run `signals --fresh` and rejudge all non-frozen slides regardless of fingerprint.
- **Child sessions (mandatory):** only rank, plan the arc, coordinate and store. Delegate each remake (`create_session`, one slide each), even in autopilot. If isolation or input delivery fails use `child-sessions.md`'s fallback. Use fresh reviewer subagents.
- **Parallel remakes:** up to four independent remakes in parallel. Private preview per worker (`--port 0`), own URL only. [Integrate serially](story-rank-remake.md).
- **Frozen slides:** `#### Frozen` in `slides.md` records the reason; `rank.mjs` marks `frozen`, `--worst` skips. Never remake, move or edit code, Captions or voice unless explicitly requested by name.
- **Definition slides:** [dictionary entries](mechanics-slides.md#definition-slides) with Visualization `slide-type: definition` get `kind: "definition"`. Exclude from flags, `judge:`, remakes and liveness. `validate`, `store` and `score --store` reject scores; `story/check.mjs` rejects Rank.
- **Ownership:** ranking session alone runs `store` or `score --store`, commits `#### Rank` and generated captions. Records, scores, tables → session files or ignored scratch. Never commit.

## Rubric (0–3 each)

Every `images` ID, including titles/headers → independent [image gate](image-quality.md).
Return `imageReviews` alongside `scores`. Any failure blocks acceptance regardless of total.

| Key | Weight | 3 means | 0 means |
|---|---|---|---|
| `thesis` | 2 | The heading (or the step that lands the message) is an action title stating a finding or point of view, true at the step it appears | A topic label or no discernible message |
| `arc` | 2 | The scene does its job in sequence; a single still can establish, explain or resolve completely | A dump or sequence without purpose |
| `focus` | 1.5 | One unmistakable focal point even in a vibrant scene, about four new things per step, narration not printed on the slide | Competing messages, wall of text or every element shouting |
| `encoding` | 2 | The visual carries the meaning: technique fits the analytical intent (position/length before area/angle/colour), animation has a role, the metaphor maps truthfully | Decoration, a misleading encoding or motion without meaning |
| `evidence` | 1.5 | Every data value says measured (n, period, source, Show evidence) or synthetic (`SYNTHETIC` visible label); conceptual numbers are not data and need no label; baseline or perspective given; limits stated. `null` when the slide makes no factual or numeric claim | Unlabelled or misleading numbers, causal claims without support |
| `voice` | 1 | Captions and Summary agree with the scene and add perspective instead of reading it | Captions contradict, ignore or recite the slide |
| `memorability` | 1 | An unforgettable visual makes the idea instantly recognizable | Interchangeable template |

For [dynamical systems](dynamics/recipes.md), judge `encoding` by whether the
audience can follow one state and explain the change, not by orbit complexity.
Check `evidence`: distinguish recorded samples from predictions, sampled
regimes from proofs and finite-time separation from a claim of chaos.

**Rate visual boringness on every slide, including titles and headers.** Thumbnail before notes:
what could you sketch from memory? Inspect reveal and hold full-size. No visual credit for facts,
captions, glow or motion alone. Score `memorability`; `boringness = 3 − memorability`.

| Boringness | `memorability` | Anchor |
|---|---|---|
| 3 | 0 | Generic title, bullets or card grid; swap labels and it fits anything. |
| 2 | 1 | Polished but predictable; the same grid with neon edges and staggered entrances. |
| 1 | 2 | A distinctive image embodies the point, even as a still: a queue wedged in a tiny gate. |
| 0 | 3 | Showstopper: a parcel avalanche jams that gate, leaving a towering silhouette beside an empty exit. |

- **Boringness 2–3 fails.** Name the dull choice in `why` and the replacement image in `fix`. Rebuild and rejudge, not just recolour.
- **Still switch caps `encoding` at 1.** `still-switch` → `validate`, `rank`, `store`, `score --store --records` reject higher. `why`: name static swap. `fix`: specify motion (travelling marks, drawing path, worker graph easing value).
- Total = weighted sum ÷ weighted maximum × 100 (`null` leaves the denominator), capped at 79 for boringness ≥2. Ties: lower `thesis + arc`, then more non-static flags, then id.
- `rank.mjs total <slide-id> --scores FILE` or [`score`](story-rank-procedure.md#record-one-review):
  one entry or `[{"id","scores":{thesis,arc,focus,encoding,evidence,voice,memorability},"why"}]`.
  Stdin → `--scores -`. Batch `rank`/`store` → array only.
- 0–1 → one-line `why`. Every slide → one-line `fix` naming `data-stories.md` §8 recipe,
  `slide-patterns.md` archetype or `visual-language.md` technique plus new action title.
- Judge record (`text.first`, `text.last`, `steps`, `marks`, `numbers`, `summary`, `captions`,
  `visualization`, `flags`, `final`) plus final captures. Missing signal (textless canvas) →
  inspect capture. Unknown ≠ zero. Use full range; decent ≈ 2.
- **Calibration anchors:** before each batch require ≥80 or recalibrate. `data-stories.md`:
  `#how-prs-land`, `#fuzzy-schedules`, `#week-of-daily-runs`. Starter: `#feature-data-story`,
  `#feature-visual-concepts`, `#feature-interaction`. Other: three author exemplars.
  First build → rubric only; disclose in ranked table.

## Flags (`rank.mjs signals`)

Flags direct attention; they never score.

| Flag | Meaning |
|---|---|
| `topic-title` | Heading is four words or fewer with no verb: likely a label, not a finding |
| `static` | No in-slide steps, animation or simulation detected; diagnostic only, a still slide can be right for its role |
| `still-switch` | Steps change the frame but none moves there; caps `encoding` at 1 and earns no motion credit ([step motion](#step-motion)) |
| `text-heavy` | More than 170 words visible at the last step |
| `bullet-list` | Six or more list items and little drawing |
| `unlabelled-numbers` | Three or more data values without a detected evidence or explanation panel or synthetic-data declaration; check provenance and qualifications manually |
| `illustrative-label-hidden` | Notes identify synthetic data but no `SYNTHETIC` label is visible on the data visualization |
| `captions-read-slide` | Over 60% of caption vocabulary is printed on the slide |
| `unclassified-visual` | Numbers or a canvas but no `#### Visualization` field |
| `unverified-final` | The runtime could not confirm the final frame (`final: "indeterminate"`): `text.last` may be mid-animation; judge from a canvas screenshot of the ended build |

An on-slide citation or original paraphrase can satisfy review without clearing
`unlabelled-numbers`. On no-verbatim briefs, keep the visible source, locator and
qualification and record the review result; don't add a quote or a math panel
just to suppress the flag.

## Step motion

`stepMotion: { changed, moving }` counts changed steps and the subset with motion:

- Running or [runtime-sampled](animation-graph.md) animation ≥200 ms changing geometry (transform, translate, scale, rotate, clip path,
  stroke offset, offset distance, path data, position or size), or animating a CSS custom property
  while element or descendant boxes move. For `--cr-tween`, the same visible paused effect
  must advance through an intermediate frame. A frozen effect or jump to the end doesn't count.
- Repeated DOM changes across post-click samples (`MutationObserver` ignores unchanged values).

Colour or opacity fades, other non-geometric transitions and next-frame swaps don't count.
Changed steps but none moving: `still-switch` unless a runtime simulation exists. No steps: `static`.

`null` (never `still-switch`): reduced-motion or `accessibility: true` extracts (rejected by `signals`),
canvas/iframe/video in slide or mounted stage layer, or autonomous DOM changes after entrance
settling (up to 2.5 s). Never extract exported stills or PDF frames.

## Deck liveness

Require scores **and** `rank --summary` → `liveness.pass`. Full nonempty extract in presentation
order. ≥50% non-frozen content live; no three quiet slides running. Titles, headers and
definitions neither count nor break runs. The first slide is the title unless its
Visualization declares a chart, `slide-type: data` or a live simulation; then it is
content. A non-frozen finale classified as a
content slide counts in the denominator and can extend a quiet run. For example,
two content slides and a content finale require at least two live slides.

Before scores: `rank.mjs liveness --url "$preview" --slides "$slides"` or current full-motion
`--extract FILE`. Same object; failure → nonzero. Still rank.
Pass a slide-list Markdown file to `--slides`, not the consumer directory.
Live liveness checks all four [step hooks](mechanics-steps.md#stepper) after
extraction builds the selected slides, so lazy preview routes are checked too.
Invalid hooks block the result. The MCP runner waits for the restored slide to
settle before its final upload closes the preview. Offline extracts cannot
validate runtime hooks.

Band ≥3 non-frozen content slides → require simulation. Check [`inertBands`](metaphors.md#band-liveness).
Validated justified `still` exemptions → add `--metaphors .cracktro-work/metaphors.json` to `liveness` or `rank`.
Short bands and justified `still` exemptions do not waive the deck-wide threshold or chart motion.

Every chart must pass inner motion. Declare the technique in `#### Visualization`. Use one
`data-cr-chart` container per outcome and `data-cr-chart-mark` on animated DOM/SVG marks.
`timeline`, `small-multiples` and [dynamical systems techniques](visual-language-techniques.md#dynamical-systems)
declare charts here. A moving trace alone does not establish a simulation. For a non-chart process
sequence or card grid, describe its mechanism and animation without those chart tags.
For canvas include visible DOM/SVG marks or annotations. During entrance or rehearsed steps,
each chart needs a running or runtime-sampled, finite ≥200 ms animation of a marked descendant's transform,
clip, opacity or stroke offset. For sampled graphs such as `CracktroViz.story`, use a finite
`stepMs` of at least 200 ms. The extractor looks for geometry or opacity changes to the
same visible mark in at least two samples of one step. Containers, slide entrances, unanimated steps and `tick()` alone
don't count. Attribute writes from `tick()` (such as SVG `x1` or a clip width) are sampled only
with a graph `stepMs` of at least 200 ms; otherwise use a CSS transition or Web Animation on the mark.
Check `chartFailures` for missing, static or partial motion. Verify explanatory
motion and complete reduced-motion plots.

Count per category per slide; `live` = simulation or animation, counted once:

- `simulations`: runtime `slide.sims` or `custom:live-simulation` in Visualization techniques or animation.
- `animations`: a `tick` hook, sampled running descendant animation, verified chart-mark transition, or a step
  that moves geometry for at least 200 ms (`stepMotion.moving`, CSS transition or Web Animation alike).
  Slide-root entrances, kicker and letter effects, slides marked only `none` or `ambient` and `still-switch`
  slides do not count.
- `data`: Visualization `slide-type: data`. A static chart is data, not motion. Steps alone don't count.

Watch full motion. Reject decorative loops and empty ticks; metadata proves nothing.
Start `longestQuiet`: prediction → mechanism moves → readable hold. Keep reduced-motion
equivalent. Never invent data or force simulations over clearer animated comparisons.
