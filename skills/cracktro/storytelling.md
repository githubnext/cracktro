# Storytelling: intent-driven, evidence-backed workflow stories

Load when generating a workflow slide or band (`default-deck.md` phases 1 to 6), reworking a weak workflow slide, or refreshing a slide whose `refresh/<slug>.md` has a `## Story` block. Load each stage guide only when you reach it.

Discover the [band adventure](adventure.md) before assigning scenes. Across the workflow story answer what the workflow does, why it was created, how it performed, what explains the outcome and why it matters. Each slide need only do its assigned job.

- Discover the narrative before choosing the metaphor. The metaphor explains; it never decorates. Evidence is explorable, not merely visible. Never trade empirical accuracy for drama or novelty.
- Read the layout's `audience` and Audience section before stage 1 (`SKILL.md` "Audience (authoring context)"). Goal selects questions and evidence; prior knowledge orders the band and prerequisites; tone and complexity choose metaphors, visualizations, code detail and pacing. Dossier `visualization.audience` specializes that profile for the slide's task, never replaces it. Review against it in stage 8. Audience fit never lowers the evidence standard.
- Data slides follow the layout's `visualization` preference (`analytical`, `editorial` default, `experimental`; `visual-language.md` §6). It tunes concept reach and repetition penalties; it never relaxes honesty, grounding or accessibility.

## Stages

| # | Stage | Guide | Output (dossier field) |
|---|---|---|---|
| 1 | Recover intent | `story-intent.md` | `intent` |
| 2 | Mine evidence selected by intent | `story-evidence.md` | `evidence[]` |
| 3 | Discover the story; write the thesis | `story-craft.md` §1 | `narrative.patterns`, `thesis`, `limits` |
| 4 | Choose structure and devices; plan beats | `story-craft.md` §2–5 | `narrative.structure`, `techniques`, `beats[]` |
| 5 | Choose the deck's skin to fit its story, topic and conference context | `theme-skins.md`; `theme-design.md` when creating a skin | Chosen or inherited deck-level skin and its rationale |
| 6 | Choose snapshot or live delivery for measured data; explore ≥ 3 concepts, screen metaphors for [simulation fit](story-delight.md#simulation-fit), and select one | `story-delight.md`, `visual-language.md`, `data-refresh.md` | `concepts[]`, `metaphor`, `visualization`; delivery choice in the measured slide's refresh plan |
| 7 | Produce slides; then compose their bands and deck | `remake-card.md`, `slide-patterns.md`, `data-stories.md`, `mechanics.md`, `story-craft.md` §6 | `layout`, `interaction`, `deck.js`, `slides.md` Visualization; `band.role`, band arcs and transitions, deck metadata; live binding and registered miner if selected |
| 8 | Editorial review | `story-review.md` | `review` |

- Stage order is a dependency order: no metaphor (6) before the thesis (3), no thesis before evidence (2) is in the ledger. Loop back when a later stage disproves an earlier one.
- Stage 5 is deck-wide: choose a skin that reinforces the discovered story and suits its topic, audience and presentation setting, including a named conference when provided. Use the [skin catalog](theme-skins.md); create a skin only when none fits (`theme-design.md`). A skin changes visual treatment, never evidence or slide meaning. For an existing deck, inherit its skin unless the user asks for a deck-wide change; never choose a different skin per slide. In a new default deck, pass the chosen direction to the branded theme designer, who implements it within the repository's identity and guidelines.
- For a new default deck, run the [independent story pitch pass](story-pitches.md)
  after deck-wide research and before the Story architect drafts the thesis and arc. Do not repeat it for each slide.
- After the draft arc, run the dedicated [metaphor scout](metaphors.md#scout-metaphors-for-the-story)
  before the phase 4 gate. It tests band-level simulations; slide producers still explore slide-level concepts.
- When a [project ontology](repo-analysis.md#map-the-project-before-outlining) helps, trace one path from the audience's question to an evidenced outcome. Introduce prerequisites before the concepts that use them, make each transition explain a relationship, and leave side branches for exploration. The graph suggests a story; it is not evidence or a slide order.
- Stage 7's band and deck composition is a cross-slide pass after the slide stories exist; stage 8's Deck pass checks it.
- `story-rank.md` is a separate scoring and remake workflow, not a storytelling stage, and never replaces stage 8 review.

Special cases:

| Story or source | Use |
|---|---|
| gh-aw execution evidence (stage 2) | [execution-data playbook](gh-aw-data.md) via `story-evidence.md`; research never authorizes grader execution |
| Plain GitHub Actions (Actions-only deck, or one CI/deploy/release slide) | [GitHub Actions guide](github-actions.md) instead of `gh-aw-data.md`, AW-only intent sources and the AW deck thesis; stages, dossier, rank and review still apply; `workflows[]` = workflow files |
| Work passing between contributors, agents, CI and reviewers | [RepoTown short film](repotown.md#direct-a-software-development-story): follow one change through town; cutscenes show who acts next, broadcasts explain what changed or stopped |
| History or team story | Stepped timeline, synchronized activity grid, crew clusters (`slide-patterns.md`, `story-craft.md` §4) only when they serve the thesis; source every measured event, count or bubble weight; follow the layout's people mode and `content-rules.md` (gh-aw: mascots, never real identities) |
| Adoption told with customer logos | Brand Grid (`brand-grid.md`): one verified brand per customer; scale through space and turnover, never numbers, duplicated logos or logos below their minimum |

## Roles (child agent sessions)

Each stage runs in a child session; `child-sessions.md` is the one role table (preloads, inputs, outputs, brief template).

| Stage | Role |
|---|---|
| 1 | Intent researcher |
| 2 | Evidence researcher |
| Before 3 (new default deck) | Story pitchers |
| 3–4 | Story architect |
| After 4 (new default deck) | Metaphor scout |
| 5 (new deck only) | Theme designer |
| 6–7 | Slide producer (explores `concepts[]` and `metaphor` before building) |
| 8 | Editor (fresh context), Rank runner, Rank reviewers |

- Separate research from creation so interpretation never leaks into evidence.
- Cache raw API output in `.cracktro-work/raw/` and reuse it; deliver relevant entries to isolated children with `child-sessions.md`'s input/output handoff, not coordinator-local paths. If unavailable, record exact queries in evidence `source`.

## Dossier (one per workflow slide)

JSON. Storage, `story/check.mjs` CLI, `--print-schema` and inventory checks: [story-dossier.md](story-dossier.md).

| Field | Holds | Guide |
|---|---|---|
| `id`, `workflows[]`, `status` | slide id, workflow ids, `measured` or `illustrative` | |
| `intent` | `source`, `provenance`, `problem`, `outcome`, `mechanism`, `beneficiaries`, `success[]`, `evolution[]`, `questions[]` | `story-intent.md` |
| `evidence[]` | `{ id, level, claim, source, value?, window?, snapshot?, uncertainty?, attribution?, derived_from? }` | `story-evidence.md` |
| `narrative` | `patterns[]`, `thesis`, `structure`, `techniques[]`, `beats[]`, `limits[]` | `story-craft.md` |
| `concepts[]` | `{ stars, name, metaphor, mechanics, scores, visual?, selected?, rationale? }` | `story-delight.md` |
| `spatial` | every slide: `candidate`, `reason`; if applicable `recipe`, `camera-purpose`, `beats[]`, `description`, `still` | [spatial check](cracktro3d-storytelling.md) |
| `visualization` | data slides: `{ takeaway, audience, data, intent[], patterns[], inventory }`; alternatives live in `concepts[].visual` | `visual-language.md` §7 |
| `metaphor` | `{ world, mapping[], mechanics[] }`; `world` repeats the selected concept's `metaphor` verbatim (`"none"` for a plain assertion-evidence slide) | `story-delight.md` |
| `layout`, `interaction` | `"<archetype>: detail"` (`slide-patterns.md` Archetypes, `Concept manifesto`, `Guide board` or `custom`); the optional exploration | `story-craft.md` §4 |
| `band` | `{ id, role }` | `story-craft.md` §6 |
| `review` | `{ stage, reviewer, scores, notes, tests }` (`tests.diversity`, `tests.encoding` with `visualization`) | `story-review.md` |
| `reconsider[]` | conditions that reopen the narrative on refresh | Refresh policy |

Dossiers are agent-facing: PR, issue and task numbers may appear in `source`, `provenance` and `attribution`; slide text still follows `content-rules.md`. Never name people anywhere.

## Deck inventory

**Bands are separate stories.** Continuity (neighbours, transitions, callbacks, repetition, distinctness) is designed and judged only among slides of the same band, in band order. A band header resets it: a band's first slide opens fresh and its last closes the band arc. Never borrow context from, write a transition into or out of, or penalise a repeat against a slide in another band; deck-level checks (metaphor worlds, dominance, the deck arc) are the only cross-band comparisons. Checker rules: [story-dossier.md](story-dossier.md#inventory-checks).

## Three levels

- Workflow: one distinctive narrative identity from its own intent and history.
- Band: an arc over related workflows (`deck.json` `bands[].arc`): one theme and motivating question (`story-craft.md` §6), with progression, contrast and a transition from each slide to the next. Never concatenate independent stories.
- Deck: the repository's adoption of agentic engineering (`deck.json` `thesis`; Actions-only: how the repo verifies and ships, `github-actions.md` §5): pacing, escalating complexity, recurring `motifs`, callbacks, surprise and alternating intensity (`story-craft.md` §6).

## Refresh policy

On a data refresh (`data-refresh.md`) of a slide with a `## Story` block:

1. Re-run the refresh queries; update `evidence[]` values, windows and snapshot.
2. Test each `reconsider[]` condition and the thesis against the new values. Still true: keep narrative, metaphor and layout; update numbers and captions only (preferred).
3. A condition fires, a beat's assertion becomes false, or new evidence contradicts the thesis: rerun stages 3–7 for that slide (stage 1 too if intent changed), keep what still holds, and say in the PR which conclusion changed and why.
4. Never keep a thesis the data no longer supports; never invent a new drama to replace it.

Slides without a `## Story` block: refresh numbers as before; when you rework one, run the stages and add the block in the same change.
