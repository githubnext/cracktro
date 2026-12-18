# Storytelling: intent-driven, evidence-backed workflow stories

Load when generating a workflow slide or band (`default-deck.md` phases 1 to 6), reworking a weak workflow
slide, or refreshing a slide whose `refresh/<slug>.md` has a `## Story` block. It orchestrates the stages;
load each stage guide only when you reach it.

Principles: research consistently, tell stories distinctively. Discover the narrative before choosing the
metaphor. The metaphor explains; it never decorates. Evidence is explorable, not merely visible. The audience
discovers something. Never trade empirical accuracy for drama, or for novelty.

Read the layout's `audience` and Audience section before stage 1. Use the readers' goal to select
questions and evidence, their prior knowledge to order the band and explain prerequisites, and their
expected tone and complexity to choose metaphors, visualizations, code detail and pacing. Dossier
`visualization.audience` specializes that same profile to the slide's analytical task; it must not
silently replace it with a different audience. Review against the profile in stage 7; see
`SKILL.md` "Audience (authoring context)". Audience fit never lowers the evidence standard.

Data slides follow the layout's `visualization` preference (`.github/cracktro.md`: `analytical`, `editorial`
by default, or `experimental`; `visual-language.md` §6). It tunes how far concepts reach and how strongly
the inventory penalises repetition; it never relaxes honesty, grounding or accessibility.

Every workflow slide answers, as one story: what the workflow does, why it was created, how it performed
against that intent, what explains the outcome, and why it matters.

## Stages

| # | Stage | Guide | Output (dossier field) |
|---|---|---|---|
| 1 | Recover intent | `story-intent.md` | `intent` |
| 2 | Mine evidence selected by intent | `story-evidence.md` | `evidence[]` |
| 3 | Discover the story; write the thesis | `story-craft.md` §1 | `narrative.patterns`, `thesis`, `limits` |
| 4 | Choose structure and devices; plan beats | `story-craft.md` §2–5 | `narrative.structure`, `techniques`, `beats[]` |
| 5 | Choose snapshot or live delivery for measured data; explore ≥ 3 concepts, screen metaphors for [simulation fit](story-delight.md#simulation-fit), and select one | `story-delight.md`, `visual-language.md`, `data-refresh.md` | `concepts[]`, `metaphor`, `visualization`; delivery choice in the measured slide's refresh plan |
| 6 | Produce slides; then compose their bands and deck | `remake-card.md`, `slide-patterns.md`, `data-stories.md`, `mechanics.md`, `story-craft.md` §6 | `layout`, `interaction`, `deck.js`, `slides.md` Visualization; `band.role`, band arcs and transitions, deck metadata; live binding and registered miner if selected |
| 7 | Editorial review | `story-review.md` | `review` |

Stage 6's band and deck composition is a cross-slide pass after the slide stories exist; stage 7's Deck pass checks that composition. `story-rank.md` is a separate scoring and remake workflow, not an additional storytelling stage, and never replaces stage 7 review.

When the story turns on how work passes between contributors, agents, CI and
reviewers, consider a [RepoTown short film](repotown.md#direct-a-software-development-story).
Follow one change through town. Use cutscenes to show who acts next and short
broadcast messages to explain what changed or why the work stopped.

For gh-aw evidence in stage 2, load [the execution-data playbook](gh-aw-data.md) through
`story-evidence.md`. It covers CLI collection beyond GitHub objects, lifecycle and episode semantics,
recorded graders, operational decisions and value-function design; research does not authorize grader execution.

Plain GitHub Actions (Actions-only deck, or one CI/deploy/release slide): load
[GitHub Actions guide](github-actions.md) instead. Replaces `gh-aw-data.md`, AW-only intent sources, AW deck
thesis; skip gh-aw steps below. Stages, dossier, rank, review still apply; `workflows[]` = workflow files.

Stage order is a dependency order: never pick a metaphor (5) before the thesis (3) exists, and never write
the thesis before evidence (2) is in the ledger. Loop back when a later stage disproves an earlier one (an
evidence gap kills a beat; review fails a metaphor).

For an evidence-supported history or team story, consider the stepped timeline, synchronized activity grid
and crew clusters in `slide-patterns.md` and `story-craft.md` §4. Use them only when they serve the thesis;
record the source for every measured event, count or bubble weight; label only visualizations derived from synthetic data `SYNTHETIC`, not conceptual parts.
Follow the layout's people mode and `content-rules.md`; gh-aw uses mascots, never real identities.

For an adoption story told with customer logos, use Brand Grid (`brand-grid.md`): one verified brand per
customer, scale shown through space and turnover (recognition, expansion, saturation, throughput, final
reveal, departure), never through numbers, duplicated logos or shrinking logos below their minimum.

## Roles (child agent sessions)

Each stage runs in a child session; `child-sessions.md` is the one role table (preloads, inputs, outputs,
brief template). Stage 1 is the Intent researcher, stage 2 the Evidence researcher, stages 3–4 the Story
architect, stages 5–6 the Slide producer (it explores `concepts[]` and `metaphor` before building) and
stage 7 the Editor, Rank runner and Rank reviewers. Separate research from creation so interpretation never
leaks into evidence. Cache raw API output in `.cracktro-work/raw/` and reuse it; deliver the relevant entries
to isolated children using `child-sessions.md`'s input/output handoff, not coordinator-local paths.
If unavailable, record exact queries in evidence `source`. The editor must use a fresh context.

## Dossier (one per workflow slide)

JSON, validated by `node <skill-dir>/story/check.mjs [--deck <deck>] <dir-or-file>…`.
For exact allowed values and one filled example, run `node <skill-dir>/story/check.mjs --print-schema`
instead of reading validator source or mining example files. This standalone command needs no layout,
does not validate a deck and prints `{dossier, visualization, customKeys, example}`. The example is
synthetic, not evidence. Producers use `remake-card.md` and their assigned dossier first.

- Default deck: scratch `.cracktro-work/stories/<slide-id>.json`, plus
  `.cracktro-work/stories/deck.json` (deck thesis, motifs, bands with arcs and ordered slide ids).
- Persisted: when the slide ships with measured data, copy the dossier into its `refresh/<slug>.md` as a
  `## Story` section holding one fenced block with info string `json story`; keep it after the refresh
  procedure (see `data-refresh.md`). Persist the matching deck-wide metadata as
  `deck.json` in the same `refresh/` folder (`data-refresh.md` Location) alongside those blocks. Maintain its thesis, motif exemptions,
  band arcs and ordered slide ids whenever the stories or deck order change. Set the layout's `stories`
  to that refresh directory so normal checks load both the dossiers and `deck.json`.

Without explicit dossier paths, the checker tries layout `stories`, `<deck>/stories`, then
`<root>/.cracktro-work/stories`, skipping empty directories. It prints the absolute sources it loads.
A configured missing path still fails rather than silently checking a different deck.
Use `--deck <directory>` to select a standalone deck without a layout; its canonical slides default to
`<deck>/slides.md`. Explicit `--slides` overrides that path. `--json` sends source diagnostics to stderr.

| Field | Holds | Guide |
|---|---|---|
| `id`, `workflows[]`, `status` | slide id, workflow ids, `measured` or `illustrative` | |
| `intent` | `source`, `provenance`, `problem`, `outcome`, `mechanism`, `beneficiaries`, `success[]`, `evolution[]`, `questions[]` | `story-intent.md` |
| `evidence[]` | `{ id, level, claim, source, value?, window?, snapshot?, uncertainty?, attribution?, derived_from? }` | `story-evidence.md` |
| `narrative` | `patterns[]`, `thesis`, `structure`, `techniques[]`, `beats[]`, `limits[]` | `story-craft.md` |
| `concepts[]` | `{ stars, name, metaphor, mechanics, scores, visual?, selected?, rationale? }` | `story-delight.md` |
| `visualization` | data slides: `{ takeaway, audience, data, intent[], patterns[], inventory }`; alternatives live in `concepts[].visual` | `visual-language.md` §7 |
| `metaphor` | `{ world, mapping[], mechanics[] }`; `world` repeats the selected concept's `metaphor` verbatim (`"none"` for a plain assertion-evidence slide) | `story-delight.md` |
| `layout`, `interaction` | `"<archetype>: detail"` (`slide-patterns.md` Archetypes, `Concept manifesto`, `Guide board` or `custom`); the optional exploration | `story-craft.md` §4 |
| `band` | `{ id, role }` | `story-craft.md` §6 |
| `review` | `{ stage, reviewer, scores, notes, tests }` (`tests.diversity`, `tests.encoding` with `visualization`) | `story-review.md` |
| `reconsider[]` | conditions that reopen the narrative on refresh | Refresh policy |

Dossiers are agent-facing: PR, issue and task numbers may appear in `source`, `provenance` and `attribution`;
slide text still follows `content-rules.md`. Never name people anywhere.

## Deck inventory

**Bands are separate stories.** Continuity (neighbours, transitions, callbacks, repetition, distinctness) is
designed and judged only among slides of the same band, in band order. A band header resets it: a band's first
slide opens fresh and its last closes the band arc. Never borrow context from, write a transition into or out of,
or penalise a repeat against a slide in another band; deck-level checks (metaphor worlds, dominance, the deck arc)
are the only cross-band comparisons.

The checker prints the inventory (slide, band, patterns, structure, metaphor world, layout, interaction)
with `--inventory`. Read it before stage 5 and at review: it fails on a reused metaphor world, on a missing
band in `refresh/deck.json` and on two slides in a planned band sharing a layout archetype or `custom: <name>`
(unless the band's `layoutRepeats` maps it to a reason), and warns when a structure + layout pair repeats more than
twice, adjacent slides in a band share a primary pattern, or a band that is not `solo: true` lists fewer than 3 or
more than 7 slides. Repetition is allowed only as a deliberate motif,
callback or justified layout repeat named in `refresh/deck.json`.

With canonical slides available, the checker also warns about stale slide ids in `bands[].slides` and
requires the first (title) and last (finale) slides, plus any `finale`/`finale-*` slide, each to be the sole member of its own
`solo: true` band, including when that band was omitted from `deck.json`. Bands named `title` or `finale`
must contain exactly one slide and set `solo: true` even in dossier-only checks.
Explicit dossier-only paths stay independent of host band membership; add `--deck` or `--slides`
to check those dossiers' deck inventory against canonical slides.

The same command appends the visualization inventory read from the layout's `slides` file (`--visuals` prints
it alone; `--tours FILE`, `--mode`, `--json`, which keeps stdout to the JSON and sends the rest to stderr;
`visual-language.md` §8). It reports technique, narrative, composition and animation frequencies, consecutive
repeats, per-tour diversity, example slides per technique and metadata coverage. Slides without a `#### Visualization` field are unclassified: counts are lower bounds, and a
technique with no example is unknown, never unused. Visual repetition only warns (a soft penalty); a deliberate
repeat records `continuity:` in the later slide's Visualization field.

Authority: `slides.md` Visualization describes the implemented slide; the dossier's `visualization` and
`concepts[].visual` record the alternatives considered and why one won. Never copy one into the other; the
checker warns when the selected concept and the slide disagree.

## Three levels

- Workflow: one distinctive narrative identity from its own intent and history.
- Band: an arc over related workflows (`deck.json` `bands[].arc`): one theme and dramatic question told in 3 to
  7 main-line slides (`story-craft.md` §6), thematic relation, contrast, complementary
  capability, and a transition line from each slide to the next. Never concatenate independent stories.
- Deck: the repository's adoption of agentic engineering (`deck.json` `thesis`; Actions-only: how repo
  verifies + ships, `github-actions.md` §5): pacing, escalating complexity,
  recurring `motifs`, callbacks, surprise, and alternating intensity (`story-craft.md` §6).

## Refresh policy

On a data refresh (`data-refresh.md`) of a slide with a `## Story` block:

1. Re-run the refresh queries; update the `evidence[]` values, windows and snapshot.
2. Test each `reconsider[]` condition and the thesis against the new values. Still true: keep the narrative,
   metaphor and layout; update numbers and captions only (prefer this).
3. A condition fires, a beat's assertion becomes false, or new evidence contradicts the thesis: rerun stages
   3–7 for that slide (stage 1 too if the workflow's intent changed), keep what still holds, and say in the PR
   which conclusion changed and why.
4. Never keep a thesis the data no longer supports; never invent a new drama to replace it.

Slides without a `## Story` block: refresh numbers as before; when you rework one, run the stages and add the
block in the same change.
