---
keywords: child sessions, roles, preloads, brief template, pipeline, delegation, creative brief
---

# Child sessions: roles, preloads, brief template and pipeline

## Roles and preloads

- Brief inline; use one skill release. Coordinator resolves [model / effort](child-sessions-coordinate.md#model-and-reasoning) at dispatch.
- **Slide producer and Rank reviewer start directly at their row**. Others read `SKILL.md` once first unless exempt below.
- Skip auto-loaded instructions. `§`: locate heading and read only that section (`view_range`).
  Follow links only for specific questions.

| Role | Phase | Preload | Inputs | Writes, then stops | Model / effort |
|---|---|---|---|---|---|
| Paper researchers, synthesizer, designers and scientific auditors | paper 1–2, 4–6 | assigned row of [paper](paper/SKILL.md) | only named inputs | one private artifact per child | small/high |
| Paper storytellers and narrative judge | paper 3 | [story competition](paper/SKILL.md#3-compete-on-story-not-truth) | dossier and audience; judge also gets blind candidates | independent arcs or comparison | large/high |
| Assessment researcher | before story | `learning/assessment.md` | pinned sources, audience only | formative set and separate sealed bank | small/high |
| Playtester | after verification | inline [blind brief](playtest/SKILL.md#blind-brief) **only**, not this guide or SKILL.md | rendered URL, profile and task | observations; close browser before questions | small/high |
| Grader | after visits | [assessment contract](playtest/SKILL.md#browser-automation) | closed session and sealed handle | private assessment scores | small/high |
| Aggregator, minimal proposer and variant editors | optimization | [experiment contract](optimize/SKILL.md) | deidentified results or one bounded proposal | separate reports or isolated patch; never approve own work | small/high |
| Structural proposer | optimization | [experiment contract](optimize/SKILL.md) | deidentified findings | proposed change to the narrative arc, not its implementation | large/high |
| Layout scout | setup | `setup-discover.md`; `setup-layout.md` | repository | proposed `.github/cracktro.md` and open questions in its reply; read-only | small/low |
| Context researcher | 1 | `default-deck.md` §Rules; `default-deck-context.md`; `repo-analysis.md` §Frame the questions, §Qualify the repository first; `content-rules.md`; `brand.md` | repository, landing page | `context.md`, `brand.json`, `brand/` | small/high |
| C4 researcher | 1 | `default-deck.md` §Rules; `default-deck-context.md` §C4 summary | repository, audience | C4 summary in reply | small/high |
| Inventory researcher | 2 | `default-deck.md` §Rules; `default-deck-inventory.md`; AW decks: `gh-aw-experiments.md`; Actions-only decks: `github-actions.md` §Read one workflow, §Map the pipeline; `ado-pipelines.md` only when `# @ado-aw` lock files exist | `context.md` | `inventory.json` | small/low |
| Intent researcher | 3 | `storytelling.md`; `story-intent.md`; AW decks: `workflow-prompts.md`; Actions-only decks: `github-actions.md` §Intent and evidence | `context.md`, `inventory.json` rows of its batch | dossier `intent` per AW or pipeline | small/high |
| Evidence researcher | 3 | `storytelling.md`; `story-evidence.md`; `default-deck-evidence.md`; `repo-analysis.md` §Collect per lens, §Check validity; Actions-only decks: `github-actions.md` §Intent and evidence; `data-refresh.md`; `refresh/evidence.md`; `content-rules.md` | dossiers with `intent`, `raw/` | dossier `evidence[]`, `raw/` cache, evidence ranges | small/high |
| Story pitcher | 4, before synthesis | `story-pitches.md` | audience, `context.md`, C4 summary, `inventory.json`, all dossiers, one lens | read-only; one whole-deck pitch in reply | large/high |
| Story architect | 4, after pitches | `story-pitches.md` §Synthesize, don't vote; `storytelling.md`; `story-craft.md`; `default-deck-arc.md`; `slide-patterns-archetypes.md` §Pick an archetype | `context.md`, C4 summary, `inventory.json`, all dossiers and independent pitches | `clusters.json`, dossier `narrative`, `stories/deck.json` with bands, roles, archetypes and transition questions; decision rationale in reply | large/high |
| Metaphor scout | 4, after draft arc and before gate | [story-building metaphor pass](metaphors.md#scout-metaphors-for-the-story); `simulator-catalog.md` §Model catalog | audience, draft `stories/deck.json`, relevant theses and evidence | validated private `.cracktro-work/metaphors.json`; tested recipe results, limits and proposed arc changes in the handoff; no slide edits | large/high |
| Theme designer | 4 preview; 5 production | [preview](creative-direction.md#preview-and-refine); production: `default-deck-theme.md`; `brand.md`; `theme-design.md`; `mechanics-styling.md` §Themes | `context.md`, available `brand.json`, `brand/`, band list from `stories/deck.json` | Preview: private `theme.md` moodboard and storyboard only; stop. Production: brand research in `brand/`, first skin, band `THEME`s, tokens and loader colours in `deck.js`, themed `favicon.svg` linked from `index.html` and `og.html`, captures; commit | small/high |
| Synth designer | 5, custom audio only; skip `--minimal` | `default-deck-synth.md`; `mechanics-styling.md` §Themes, sound and audio isolation | `context.md`, moodboard, theme commit | Continuous `soundtrack` and action `sounds` in `deck.js`; commit | small/high |
| Shell builder | 6 | `default-deck.md` §Execution contract; `default-deck-slides.md`; `mechanics-slides.md`; `slide-patterns-title.md` §Title slide | `stories/deck.json`, theme commit, optional synth commit | `index.html` script tags, one stub `deck/<id>.js` and `slides.md` section per planned id (in order), band headers, `TOURS`, shared kit helpers; commit | small/high |
| Slide producer | 6 | `remake-card.md` | its dossier, band and relevant audience, policy and evidence excerpts, source ranges, approved metaphor-plan entries when applicable | its slide block or module, its slide-list section (with Visualization), assigned refresh plan with `review.stage: plan`, recorded clip and voice index, dossier `concepts[]`, `layout`; commit | small/high |
| Editor | 4 preview; 7 review | Preview: [treatment comparison](creative-direction.md#preview-and-refine); review: `story-review.md`; `storytelling.md` | Preview: brief and boards; review: one band's dossiers and captures, `stories/deck.json` | Preview: read-only recommendation. Review: dossier `review` and the persisted refresh Story block updated to `review.stage: slide`; change requests in its reply; read-only for slide code | small/high |
| Rank runner | 7 | `story-rank-procedure.md` §Procedure; `SKILL.md` §Preview loop | merged branch | full-motion extract, records and captures on disk; rank summary and confirmation inputs for the coordinator; never stores or commits ranks | small/low |
| Rank reviewer | 7 | `story-rank.md` §Rubric, §Flags | audience, compact records, calibration anchors and accessible capture paths | read-only; return scores and visual defects as text, never images or files | small/high |
| Verifier | 7 | `SKILL.md` §Preview loop; `default-deck-review.md`; `a11y.md`; `diagnose.md`; `perf.md` | merged branch | defect list per slide id, check results; fixes only shared-shell defects | small/low |
| Integrated verifier | after every merge or fix | `child-sessions-review.md` §Integrated revision verification; `story-rank-procedure.md` §Procedure; `SKILL.md` §Preview loop; applicable Verifier check guides | exact integrated SHA, changed slide IDs, audience and required host checks | revision-scoped extraction, captures, check summary and fresh reviewer inputs; read-only | small/low |

- **No AWs** (Actions-only, `default-deck.md` "Repository modes"): batch Intent + Evidence researchers per
  pipeline role, not AW cluster. Preload `github-actions.md`; drop `gh-aw-data.md`, `gh-aw-experiments.md`,
  `workflow-prompts.md`. Story architect uses the Actions arc (`github-actions.md` §Story strategies for
  Actions); no campaign, experiment or AW-proposal slide unless asked.
- **Calibration anchors**: first build → disclose none, rubric only. Later → name three
  [calibration slides](story-rank.md#rubric-03-each).
- **Small deck** (<~12 AWs): may combine Intent + Evidence per batch. Keep independent pitches.
  Separate research from production. Independent Editor and Rank reviewers; resume band reviewers for rechecks.
- **Theme designer**: dedicated browser child. Research available landing page, docs and brand pages
  independently; never reuse starter green grid (`default-deck-theme.md`).
- **Cited work:** researchers inspect authoritative sources, reuse/register verified
  [CSL records](bibliography.md), map slide ids, roles and limits. One writer per new record.
  Producers own Markdown uses, not generated metadata.
- **Research batches**: cluster or ~5 AWs. Deliver relevant `raw/` entries; coordinate queries, avoid repeats.
- **Slide producer**: one per slide. Own `deck/<id>.js` (or block and CSS in `deck.js`) and
  `<slides>` section only. No shared shell, `index.html`, other slides, Rank edits or `captions.js`
  commits. Define helpers locally; report names for coordinator promotion. Remakes preserve hero
  and band titles unchanged.
- **Slide migration** (`update.md` §6.1): one producer per affected slide, even one-line renames.
  `Migration` brief → inline API, migration and verify rows in `<Slide: ...>`. Never coordinator.
- Before the next batch, commit regenerated captions, archive integrated producers and refresh
  source ranges, neighbours and the visualization inventory from the merged deck.

For every downstream brief, inline the relevant `.github/cracktro.md` creative
direction: objective, band entry/exit, panel cues, skin, energy, participation,
constraints and acceptance test. Keep `Confirmed` and `Inferred` separate when
relaying decisions; delegation does not make the chosen default operator-approved.
Deliver private references via [verified transfer](child-sessions-handoff.md#image-handoff).
Respect narrower role inputs: audience and permitted context only for independent
assessment, blind playtesters and Rank review; Editors compare against the board.

For a workspace, brief the member, workspace pin, shared resources and local
override paths. Use `workspace.mjs preview <member> --port 0` instead of
`serve.mjs`. Keep shared files out of slide tasks.

## Brief template

Inline ≤30 lines. Omit unused fields. Transfer large inputs; no parent paths.

For Rank reviewers, use only this template:

```markdown
Review <band, ids, revision>. Read only: <Rubric and Flags>, <audience, anchors>,
<records, capture paths>. No shell, file writes, browser or delegation.
Inspect frames. Score 0–3 each (evidence null if inapplicable).
Recheck: explain score drift at unchanged fingerprints in why.
Text only: coverage and clean, defects or blockers; separately [{id,revision,scores,why,fix}].
I will validate and save the scores.
```

```markdown
<Role> for <deck>. Request: <relevant verbatim request>. Own only <paths or fields>.
Base: <deck branch>; expected full SHA: <full SHA>.
Before any deck read, setup or edit, run [isolated preflight](child-sessions-handoff.md#isolated-child-handoff)
with `--expected <full-sha> --root <child-root>` (<explicit --fast-forward permission if fresh and isolated>).
Stop on dirty, missing or diverged; if behind, stop unless fast-forward is authorized, then recheck.
Do not reset, stash, switch a shared checkout or substitute the remote tip.
Reviewed release: <tag>. <child-local install command and version check>
Preload: <only this role's list; producer: remake-card.md alone>.
Inputs: <inline or verified local paths; delivery and return route>.
Producer: <SKILL_DIR, DECK_DIR, SLIDE_ID, STORY_FILE, SLIDES_FILE and JS_FILE with ranges,
CSS anchor, helpers, caption/voice commands, host checks, slide draft or repair>.
Preview: distinct port per slide. Omit the URL for verify/slide.mjs; otherwise use serve.mjs --port 0
and only its printed URL. Never share ports or stop another worker's server. Close yours on exit.

## Context
Audience: <layout audience summary, familiarity, goal, tone, depth, evidence and assumptions>.
<Mode, layout, people, visibility, host rules, phase decisions, frozen slides>.
<Band, panels, acceptance>. Confirmed: <choices>. Inferred: <defaults>.
<Browser capability record from preflight.mjs, package/browser policy and blocked status; no sibling paths>.
<Slide: rank row if remaking, band thesis/question, role, incoming/outgoing questions,
same-band neighbours in order: id, heading, Summary, archetype/Visualization>.
<Image handoff if relevant: policy, purpose, pattern, asset ID, crop, live layers,
access and disclosure requirements, fallback.>

Keep the id. Preserve the hero/title slide and every band-title slide. Label visualizations derived from synthetic data `SYNTHETIC`; leave conceptual slides unlabelled.
Before using a suggested point, verify it against the delivered data plan; flag discrepancies.
<Role checks and stop condition. Producer: card checklist plus host checks; save the fresh
reviewer's text score array at SCORES_FILE.>

## Finish
<Commit owned paths only, confirmed identity and trailer. Read-only: no commit.
Shared: commit only in assigned Git slot.> Do not push or open a PR.
Reply in ≤10 lines: SHA, files, result, checks and skips, capture paths, blockers and added helpers.
Return required inline outputs separately.
```

## Pipeline

```mermaid
flowchart LR
  S[Layout scout] --> L[Coordinator: layout + scaffold --minimal]
  C[Context] --> R[Intent + evidence batches]
  I[Inventory] --> R
  R --> F[Interview or infer brief] --> B[Three independent story pitchers] --> A[Story architect synthesizes] --> X[Metaphor scout tests simulations] --> G[Storyboard review]
  D[C4 summary] --> F
  L --> F
  G --> J[Phase 4 contract and autonomous handoff] --> K[Theme designer] --> H[Shell builder]
  K -. Custom audio outside minimal mode .-> Y[Synth designer] --> H
  H --> DRAFT[Draft new copy per slide] --> P[One producer per slide, up to four in parallel]
  P --> M[Serial merges and verification] --> R2[Joined transcript review] --> E[Editors per band] --> N[Rank runner] --> Q[Rank reviewers per band] --> N2[Coordinator: store] --> V[Verifier]
  E -->|rejected copy| FIX[Repair flagged fields] --> P
  N2 -->|"below 75, or 75 to below 80 not eligible"| P
  N2 -->|"75 to below 80, fix names at most two criteria, no prior targeted fix"| T[Targeted fix] --> M
```

Coordinator: merge theme → optional synth (never in `--minimal`) → shell → each producer. Run Editors, Rank runner and reviewers
on merged branch. Change requests and slides below 80 → new producers (`story-rank-remake.md`
§Remaking the selected slides). Eligible near miss → one targeted fix (§Near misses); other
below 80 → full remake. Run Verifier; prepare PR yourself.
