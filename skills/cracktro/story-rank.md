# Story rank

Rank every slide by storytelling quality, then remake the N worst. The rubric distils `story-review.md`, the
`data-stories.md` review checklist and `visual-language.md` into criteria judged from what the audience sees,
without a dossier. Ranking never replaces stage 8 review of a remade slide.

| When you need | Load |
|---|---|
| Extract, judge, rank, confirm, select and store; `rank.mjs` CLI; stored `#### Rank` field and cache; new-slide gate | [story-rank-procedure.md](story-rank-procedure.md) |
| Band arc pass; remaking selected slides; merging child branches (`merge-slides.mjs`) | [story-rank-remake.md](story-rank-remake.md) |
| To judge slides (Rank reviewer) | only §Rubric and §Flags below |

## Shared rules

For a band or deck also run the [Adventure Profile](adventure-profile.md) on
fresh rendered visits. Do not average slide totals into a band judgment.

- **Audience:** Read the layout's `audience` summary and Audience section and deliver them to reviewers and remake producers. Judge clarity, significance, evidence and complexity for those readers, not for the reviewer.
- **Acceptance:** at least 80% of ranked slides must score 85/100 or higher; every other slide must score at least 70/100. The [boringness cap](#rubric-03-each) stays at 79 and remains a separate failure. The last slide has a separate [90/100 acceptance gate](story-rank-procedure.md#finale-gate).
- If the audience changes, run `signals --fresh` and judge the non-frozen slides again even when their fingerprints match; audience is not part of the cache key.
- **Child sessions (mandatory):** the ranking session only ranks, plans the arc, coordinates and stores. Every remake runs in its own child session (`create_session`, one slide each), even for one slide or in autopilot; use `child-sessions.md`'s fallback when isolated sessions are unavailable or cannot obtain their inputs. Inline remakes bloat the ranking context until compaction loses the ranking state. Reviewers are fresh subagents.
- **Parallel remakes:** run up to four independent remakes in parallel, each with its own preview server (`--port 0`) and only its own URL; integrate them serially ([story-rank-remake.md](story-rank-remake.md)).
- **Frozen slides:** a `slides.md` section with a `#### Frozen` field (its reason) is locked. `rank.mjs` marks it `frozen` and `--worst` skips it. Never select it for a remake, edit its code, Captions or voice, or move it in a band arc pass, unless an explicit request names it.
- **Definition slides:** a section whose Visualization declares `slide-type: definition` (a dictionary entry, [definition slides](mechanics-slides.md#definition-slides)) is exempt. `rank.mjs` marks it `kind: "definition"`: no flags, never on the `judge:` line, never a remake candidate, not counted for liveness. `validate`, `store` and `score --store` reject scores for it, and `story/check.mjs` requires no Rank (and rejects one).
- **Ownership:** only the ranking session runs `store` or `score --store` and commits `#### Rank` fields and the generated captions file. Keep records, scores and ranked tables in the session's files folder or ignored scratch, never in commits.

## Rubric (0–3 each)

For every `images` ID in a record, also apply the independent
[rendered image gate](image-quality.md), including on titles and band headers.
Return `imageReviews` alongside `scores`. This is a prerequisite, not an
eighth story criterion. A failing image blocks acceptance regardless of total.

| Key | Weight | 3 means | 0 means |
|---|---|---|---|
| `thesis` | 2 | The heading (or the step that lands the message) is an action title stating a finding or point of view, true at the step it appears | A topic label or no discernible message |
| `arc` | 2 | The scene does its job in sequence; a single still can establish, explain or resolve completely | A dump or sequence without purpose |
| `focus` | 1.5 | One unmistakable focal point even in a vibrant scene, about four new things per step, narration not printed on the slide | Competing messages, wall of text or every element shouting |
| `encoding` | 2 | The visual carries the meaning: technique fits the analytical intent (position/length before area/angle/colour), animation has a role, the metaphor maps truthfully | Decoration, a misleading encoding or motion without meaning |
| `evidence` | 1.5 | Every data value says measured (n, period, source, Show evidence) or synthetic (`SYNTHETIC` visible label); conceptual numbers are not data and need no label; baseline or perspective given; limits stated. `null` when the slide makes no factual or numeric claim | Unlabelled or misleading numbers, causal claims without support |
| `voice` | 1 | Captions and Summary agree with the scene and add perspective instead of reading it | Captions contradict, ignore or recite the slide |
| `memorability` | 1 | An unforgettable visual makes the idea instantly recognizable | Interchangeable template |

**Rate visual boringness on every slide, including titles and headers.** Look at the
rendered thumbnail before reading the notes. What could you sketch after looking away?
Check the key reveal and held frame at full size. A surprising fact, clever caption,
glow or motion alone cannot earn visual credit. Record the inverse in `memorability`;
the rank table and JSON report `boringness = 3 − memorability`.

| Boringness | `memorability` | Anchor |
|---|---|---|
| 3 | 0 | Generic title, bullets or card grid; swap labels and it fits anything. |
| 2 | 1 | Polished but predictable; the same grid with neon edges and staggered entrances. |
| 1 | 2 | A distinctive image embodies the point, even as a still: a queue wedged in a tiny gate. |
| 0 | 3 | Showstopper: a parcel avalanche jams that gate, leaving a towering silhouette beside an empty exit. |

- **Boringness 2–3 fails.** Name the dull choice in `why` and the replacement image in `fix`. Rebuild and rejudge, not just recolour.
- **Still switch caps `encoding` at 1.** A record flagged `still-switch` changes across presenter steps without moving: each click swaps one still state for another. `validate`, `rank`, `store` and `score --store --records` reject a higher `encoding`. Name the swap in `why` and, in `fix`, the motion that carries the change (marks travelling to their new positions, a path drawing, a worker graph easing a value).
- Total = weighted sum ÷ weighted maximum × 100 (`null` leaves the denominator), capped at 79 for boringness ≥2. Ties: lower `thesis + arc`, then more non-static flags, then id.
- For `rank.mjs total <slide-id> --scores FILE` or [recording one review](story-rank-procedure.md#record-one-review) with `score`, the scores JSON can be a single entry or an array of entries with shape `[{"id","scores":{thesis,arc,focus,encoding,evidence,voice,memorability},"why"}]`. Use `--scores -` for stdin. The criterion names are keys in the `scores` object; send an array for batch `rank` and `store`.
- Scores of 0 or 1 need a one-line `why`. Every slide gets a one-line `fix` naming the `data-stories.md` §8 recipe, `slide-patterns.md` archetype or `visual-language.md` technique to apply, plus a new action title.
- Judge from the record (`text.first`, `text.last`, `steps`, `marks`, `numbers`, `summary`, `captions`, `visualization`, `flags`, `final`) plus final-frame captures. Unknown is not zero: when the record cannot show a criterion (a canvas animation with no text), score from a capture, never guess low.
- Use the full range; a decent slide is mostly 2s.
- **Calibration anchors:** before each batch, score `#how-prs-land`, `#fuzzy-schedules` and `#week-of-daily-runs` (strong per `data-stories.md`) and expect totals ≥ 80; otherwise recalibrate. Starter deck: `#feature-data-story`, `#feature-visual-concepts` and `#feature-interaction`. Other decks: three slides the author names as exemplary. A deck's first build has none: score against the rubric alone and say so in the ranked table.

## Flags (`rank.mjs signals`)

Flags direct attention; they never score.

| Flag | Meaning |
|---|---|
| `topic-title` | Heading is four words or fewer with no verb: likely a label, not a finding |
| `static` | No in-slide steps, animation or simulation detected; diagnostic only, a still slide can be right for its role |
| `still-switch` | Steps change the frame but none moves there; caps `encoding` at 1 and earns no motion credit ([step motion](#step-motion)) |
| `text-heavy` | More than 170 words visible at the last step |
| `bullet-list` | Six or more list items and little drawing |
| `unlabelled-numbers` | Three or more data values, no Show evidence and no visible `SYNTHETIC` label when values are generated |
| `illustrative-label-hidden` | Notes identify synthetic data but no `SYNTHETIC` label is visible on the data visualization |
| `captions-read-slide` | Over 60% of caption vocabulary is printed on the slide |
| `unclassified-visual` | Numbers or a canvas but no `#### Visualization` field |
| `unverified-final` | The runtime could not confirm the final frame (`final: "indeterminate"`): `text.last` may be mid-animation; judge from a canvas screenshot of the ended build |

## Step motion

The extractor records `stepMotion: { changed, moving }` for every slide it walks: steps that changed the slide and,
of those, steps that moved to their new state. A step moves when it starts a running animation of at least 200 ms
that changes geometry (transform, translate, scale, rotate, clip path, stroke offset, offset distance, path data,
position or size), or that animates a CSS custom property while the boxes of its element and descendants move. A step
also moves when script keeps changing the slide's DOM across the samples after the click (a worker graph, `tick` or
kinetic effect); a `MutationObserver` counts those changes, and writes that leave a value unchanged do not count.
Opacity and colour fades (including a colour held in a custom property), transitions on other properties and an
instant swap rendered on the next frame are still switches. `flags` adds `still-switch` when at least one step
changed the slide and none moved, unless the slide has a runtime simulation.

`stepMotion` is `null`, and the slide is never a still switch, when the walk cannot tell: reduced-motion and
`accessibility: true` extracts (which `signals` rejects), a slide that draws on a canvas, iframe or video in the slide
or a layer it mounts on the stage, and a slide whose DOM keeps changing on its own after its entrance comes to rest (up to 2.5 s). A slide
without steps is `static` instead, a separate diagnostic case. Exported stills and PDF frames are never extracted.

## Deck liveness

For a complete deck, require `rank --summary` → `liveness.pass` **in addition to** individual scores.
At least half the non-frozen content slides must be live, with no three quiet ones in a row.
Use the full extract in presentation order. Titles, band headers and definition slides neither count nor break a run;
an empty sample cannot pass. A partial extract cannot certify the deck.

To gate a revision before editorial scores exist, use
`rank.mjs liveness --url "$preview" --slides "$slides"` (or `--extract FILE`
with a current full-motion extract). It prints the same liveness object and
returns a nonzero exit status if the gate fails. This does not replace ranking.

Each band with at least three non-frozen content slides also needs a simulation slide;
`inertBands` lists those without one ([band liveness](metaphors.md#band-liveness)). Add
`--metaphors .cracktro-work/metaphors.json` to `liveness` or `rank` to exempt bands the
validated metaphor pass records as a justified `still`.

Every chart must also pass the inner-motion gate, regardless of the live-slide count.
Put `data-cr-chart` on each chart container and `data-cr-chart-mark` on the DOM or
SVG data marks that animate. Use separate containers for plots that measure different
outcomes. The extractor samples entrances and rehearsed steps for a running, finite
animation of at least 200 ms that changes a marked descendant's transform, clip,
opacity or stroke offset. It does not count the chart container, a slide entrance,
an unanimated step or a `tick()` hook as chart motion. For a canvas-only chart, make a
visible DOM or SVG data mark or annotation part of the build; the checker does not
inspect canvas pixels. Declare the chart technique in `#### Visualization` so a chart
slide with missing markup fails. Missing, static or partially animated charts are
listed under `chartFailures`. Confirm that the motion explains the data and that
the reduced-motion view shows the complete plot.

Counts are slides, not objects. A simulation animating a chart can count in all three categories
but contributes only once to `live` (simulation or animation):

- `simulations`: runtime `slide.sims` or `custom:live-simulation` in Visualization techniques or animation.
- `animations`: a `tick` hook, sampled running descendant animation or verified chart-mark transition.
  Slide-root entrances, kicker and letter effects, slides marked only `none` or `ambient` and `still-switch`
  slides do not count.
- `data`: Visualization `slide-type: data`. A static chart is data, not motion. Steps alone don't count.

Watch the change in full motion: hooks and metadata are signals, not proof. Reject decorative loops
and empty ticks. Start with `longestQuiet`: turn a claim into a prediction, show the mechanism move,
then hold the consequence so the audience can read it. Keep a reduced-motion equivalent. Don't invent
data or force a simulation where an animated comparison tells the story better.
