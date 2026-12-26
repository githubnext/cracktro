---
keywords: storytelling, workflow stories, intent, evidence, stages, dossier, roles
---

# Storytelling: intent-driven, evidence-backed workflow stories

Workflow slides/bands (`default-deck.md` phases 1–6), remakes, refreshes with `## Story` in `refresh/<slug>.md` → load by stage.

Plan the [band adventure](adventure.md) before assigning scenes. Cover purpose, mechanism, performance, explanation and significance across the story, not per slide.

- Choose explanatory metaphors after narrative. Make evidence explorable. Preserve empirical accuracy.
- Before stage 1 read layout `audience` and Audience section (`SKILL.md` "Audience (authoring context)").
  Goals → questions/evidence. Familiarity → prerequisites/order. Tone/depth → metaphor, visuals,
  code, pacing. Specialize in `visualization.audience`; review in stage 8.
- Data → layout `visualization` (`analytical`, `editorial` default, `experimental`;
  `visual-language.md` §6). Tune reach and repetition penalties, never honesty, grounding or accessibility.

## Stages

| # | Stage | Guide | Output (dossier field) |
|---|---|---|---|
| 1 | Recover intent | `story-intent.md` | `intent` |
| 2 | Mine evidence selected by intent | `story-evidence.md` | `evidence[]` |
| 3 | Discover the story; write the thesis | `story-craft.md` §1 | `narrative.patterns`, `thesis`, `limits` |
| 4 | Choose structure and devices; plan beats | `story-craft.md` §2–5 | `narrative.structure`, `techniques`, `beats[]` |
| 5 | Choose the deck's skin to fit its story, topic and conference context | `theme-skins.md`; `theme-design.md` when creating a skin | Chosen or inherited deck-level skin and its rationale |
| 6 | Choose snapshot or live delivery for measured data; explore ≥ 3 concepts, screen metaphors for [simulation fit](story-delight.md#simulation-fit), and select one | `story-delight.md`, `visual-language.md`, `data-refresh.md` | `concepts[]`, `metaphor`, `visualization`; delivery choice in the measured slide's refresh plan |
| 7 | Produce slides; integrate the planned bands and deck | `remake-card.md`, `slide-patterns.md`, `data-stories.md`, `mechanics.md`, `story-craft.md` §6 | `layout`, `interaction`, `deck.js`, `slides.md` Visualization; `band.role`, band arcs and transitions, deck metadata; live binding and registered miner if selected |
| 8 | Editorial review | `story-review.md` | `review` |

- Ledger → thesis → metaphor. Contradiction → revisit earlier stage.
- Stage 5: choose a [skin](theme-skins.md) that reinforces the story and suits its topic, audience and presentation setting, including a named conference. For a new talk without a clear fit or brand, use the [project-name fallback](theme-skins.md#choosing-a-skin). Create a custom skin only when the shipped looks cannot meet the brief (`theme-design.md`). Preserve evidence and meaning. For an existing deck, inherit its skin unless the user asks for a deck-wide change; never choose a different skin per slide. For new default decks hand direction to the theme designer for repository branding.
- New default: deck research → [creative brief](creative-direction.md#research-then-interview) →
  [independent pitches](story-pitches.md) once → architect drafts thesis/arc →
  [metaphor scout](metaphors.md#scout-metaphors-for-the-story) tests band simulations →
  stage 5 storyboard review and creative contract at the phase 4 gate.
  Producers still explore per-slide concepts.
- Optional [ontology](repo-analysis.md#map-the-project-before-outlining): trace audience question
  to evidenced outcome. Prerequisites first; explain links at transitions. Side branches optional.
  Graph ≠ evidence or slide order.
- Stage 7: integrate against the band map. Stage 8: check composition against the storyboard.
  `story-rank.md` scoring/remakes never replace review.

Special cases:

| Story or source | Use |
|---|---|
| gh-aw execution evidence (stage 2) | [execution-data playbook](gh-aw-data.md) via `story-evidence.md`; research never authorizes grader execution |
| Plain GitHub Actions (Actions-only deck, or one CI/deploy/release slide) | [GitHub Actions guide](github-actions.md) instead of `gh-aw-data.md`, AW-only intent sources and the AW deck thesis; stages, dossier, rank and review still apply; `workflows[]` = workflow files |
| Work passing between contributors, agents, CI and reviewers | [RepoTown short film](repotown.md#direct-a-software-development-story): follow one change through town; cutscenes show who acts next, broadcasts explain what changed or stopped |
| A backlog grows, recovers or oscillates | [Dynamical systems recipes](dynamics/recipes.md): follow one state across time and phase space; distinguish observed traces from model interventions and state the horizon in `narrative.limits`. |
| History or team story | Stepped timeline, synchronized activity grid, crew clusters (`slide-patterns.md`, `story-craft.md` §4) only when they serve the thesis; source every measured event, count or bubble weight; follow the layout's people mode and `content-rules.md` (gh-aw: mascots, never real identities) |
| Adoption told with customer logos | Brand Grid (`brand-grid.md`): one verified brand per customer; scale through space and turnover, never numbers, duplicated logos or logos below their minimum |

## Roles (child agent sessions)

Delegate each stage per `child-sessions.md` (preloads, inputs, outputs, brief).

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

- Separate research from creation.
- Reuse API cache `.cracktro-work/raw/`. Transfer relevant entries per `child-sessions.md`,
  never coordinator paths. Unavailable → exact queries in evidence `source`.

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
| `visualization` | data slides: `{ takeaway, audience, data, intent[], patterns[], inventory, engines: { considered[], reason } }`; alternatives live in `concepts[].visual` | `visual-language.md` §7, [engine catalog](visualization-engines.md) |
| `metaphor` | `{ world, mapping[], mechanics[] }`; `world` repeats the selected concept's `metaphor` verbatim (`"none"` for a plain assertion-evidence slide) | `story-delight.md` |
| `layout`, `interaction` | `"<archetype>: detail"` (`slide-patterns.md` Archetypes, `Concept manifesto`, `Guide board` or `custom`); the optional exploration | `story-craft.md` §4 |
| `band` | `{ id, role }` | `story-craft.md` §6 |
| `review` | `{ stage, reviewer, scores, notes, tests }` (`tests.diversity`, `tests.encoding` with `visualization`) | `story-review.md` |
| `reconsider[]` | conditions that reopen the narrative on refresh | Refresh policy |

Agent-only: PR/issue/task numbers allowed in `source`, `provenance`, `attribution`.
Slides → `content-rules.md`. Never name people anywhere.

## Deck inventory

**Bands are separate stories.** Reset continuity at each header. Open fresh, close the arc and judge neighbours, transitions, callbacks and repetition only within that band in order. Compare across bands only for metaphor worlds, dominance and deck arc ([checks](story-dossier.md#inventory-checks)).

## Three levels

- Workflow → distinct story from intent and history.
- Band → `deck.json` `bands[].arc`: one theme/question, progression, contrast, linked transitions
  (`story-craft.md` §6). No unrelated stories.
- Deck → `deck.json` `thesis`: agentic engineering adoption (Actions-only: verification and
  shipping, `github-actions.md` §5). Pace complexity, alternate intensity, reuse `motifs`,
  callbacks and surprise (`story-craft.md` §6).

## Refresh policy

`## Story` present (`data-refresh.md`):

1. Rerun queries; update `evidence[]` values, windows, snapshot.
2. Test `reconsider[]`, beats and thesis. Still valid → numbers and captions only.
3. Condition fires or assertion/thesis fails → rerun 3–7 (also 1 if intent changed).
   Keep supported material only; explain changed conclusion in PR. Never invent drama.

No `## Story` → refresh numbers. Rework → run stages and add block together.
