# Child sessions: roles, preloads, brief template and pipeline

## Roles and preloads

- Every child gets its brief inline and uses the same skill release.
- **Slide producer and Rank reviewer start directly at their row**, not at `SKILL.md`, the child-session guides
  or the coordinator's reading list. Other roles read `SKILL.md` once, then their row.
- Do not reread auto-loaded instructions. `§` means read just that section (locate headings, then
  `view_range`). Follow a reference only to answer a specific open question.

Coordinator: resolve the [model / effort](child-sessions-coordinate.md#model-and-reasoning)
column at dispatch, not as an extra child preload.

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
| Theme designer | 5 | `default-deck-theme.md`; `brand.md`; `theme-design.md`; `mechanics-styling.md` §Themes | `context.md`, `brand.json`, `brand/`, band list from `stories/deck.json` | its own brand research in `brand/`, moodboard `theme.md`, first skin, band `THEME`s, tokens and loader colours in `deck.js`, themed `favicon.svg` linked from `index.html` and `og.html`, captures; commit | small/high |
| Synth designer | 5 | `default-deck-synth.md`; `mechanics-styling.md` §Themes, sound and audio isolation | `context.md`, moodboard, theme commit | `MUSIC`, `THEME.prog` and `sound` sections of `deck.js`; commit | small/high |
| Shell builder | 6 | `default-deck.md` §Execution contract; `default-deck-slides.md`; `mechanics-slides.md`; `slide-patterns-title.md` §Title slide | `stories/deck.json`, theme and synth commits | `index.html` script tags, one stub `deck/<id>.js` and `slides.md` section per planned id (in order), band headers, `TOURS`, shared kit helpers; commit | small/high |
| Slide producer | 5–6 | `remake-card.md` | its dossier, band and relevant audience, policy and evidence excerpts, source ranges, approved metaphor-plan entries when applicable | its slide block or module, its slide-list section (with Visualization), assigned refresh plan with `review.stage: plan`, recorded clip and voice index, dossier `concepts[]`, `layout`; commit | small/high |
| Editor | 7 | `story-review.md`; `storytelling.md` | one band's dossiers and captures, `stories/deck.json` | dossier `review` and the persisted refresh Story block updated to `review.stage: slide`; change requests in its reply; read-only for slide code | small/high |
| Rank runner | 7 | `story-rank-procedure.md` §Procedure; `SKILL.md` §Preview loop | merged branch | full-motion extract, records and captures on disk; rank summary and confirmation inputs for the coordinator; never stores or commits ranks | small/low |
| Rank reviewer | 7 | `story-rank.md` §Rubric, §Flags | audience, compact records, calibration anchors and accessible capture paths | read-only; return scores and visual defects as text, never images or files | small/high |
| Verifier | 7 | `SKILL.md` §Preview loop; `default-deck-review.md`; `a11y.md`; `diagnose.md`; `perf.md` | merged branch | defect list per slide id, check results; fixes only shared-shell defects | small/low |
| Integrated verifier | after every merge or fix | `child-sessions-review.md` §Integrated revision verification; `story-rank-procedure.md` §Procedure; `SKILL.md` §Preview loop; applicable Verifier check guides | exact integrated SHA, changed slide IDs, audience and required host checks | revision-scoped extraction, captures, check summary and fresh reviewer inputs; read-only | small/low |

- **No AWs** (Actions-only, `default-deck.md` "Repository modes"): batch Intent + Evidence researchers per
  pipeline role, not AW cluster. Preload `github-actions.md`; drop `gh-aw-data.md`, `gh-aw-experiments.md`,
  `workflow-prompts.md`. Story architect uses the Actions arc (`github-actions.md` §Story strategies for
  Actions); no campaign, experiment or AW-proposal slide unless asked.
- **Calibration anchors**: none on a deck's first build (say so; reviewers use the rubric alone). Later, name
  three [calibration slides](story-rank.md#rubric-03-each).
- **Small deck** (fewer than about 12 AWs): Intent and Evidence may combine per batch. Still run the
  independent story pitch pass. Never combine research with slide production; Editor and Rank
  reviewers are always fresh.
- **Theme designer** is always a dedicated browser child with web access (landing page, docs, brand pages). It
  researches the repository's visual identity itself and never reuses the starter's green grid look
  (`default-deck-theme.md`).
- **Cited work:** researchers must inspect authoritative sources, reuse or register verified
  [CSL records](bibliography.md), and map each to slide ids, roles and limitations. Assign
  one writer per new record. Producers own uses in their Markdown, not generated metadata.
- **Research batches**: by cluster or about five AWs; deliver relevant `raw/` cache entries and coordinate
  queries so children do not repeat cached work.
- **Slide producer**: one per slide. Owns its `deck/<id>.js` (single-file deck: its block and slide CSS in
  `deck.js`) and its `<slides>` section. Never edits shared shell, `index.html`, other slides or Rank fields,
  or commits `captions.js`. A needed shared helper is defined locally and named in the reply; the coordinator
  decides on promotion. A remake never deletes or edits the hero/title slide or band-title slides.
- **Slide migration** (`update.md` §6.1): a Slide producer with a `Migration` brief, one per affected
  slide, even for a one-line API rename. Inline its release-migration rows (API, migration, verify)
  in `<Slide: ...>`. The coordinator never applies slide migrations itself.
- Before the next batch, commit regenerated captions, archive integrated producers and refresh
  source ranges, neighbours and the visualization inventory from the merged deck.

## Brief template

Inline the brief (≤30 lines before inputs). Omit unused fields. Deliver larger inputs;
never substitute a parent path.

For Rank reviewers, use only this template:

```markdown
Review <band, ids, revision>. Read only: <Rubric and Flags excerpts>, <audience and anchors>,
<compact records and exact capture paths>. No shell, file writes, browser or delegation.
Inspect the assigned frames. Return text only: coverage and clean, defects or blocked reasons;
separately return [{id,scores,why,fix}] for judged ids. I will validate and save the scores.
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
Inputs: <inline or verified child-local destinations, delivery and return route>.
Producer: <SKILL_DIR, DECK_DIR, SLIDE_ID, STORY_FILE, SLIDES_FILE and JS_FILE with ranges,
CSS anchor, helper names, caption/voice commands and host checks>.
Preview: distinct port per slide. Omit the URL for verify/slide.mjs; otherwise use serve.mjs --port 0
and only its printed URL. Never share ports or stop another worker's server. Close yours on exit.

## Context
Audience: <layout audience summary, familiarity, goal, tone, depth, evidence and assumptions>.
<Repository mode, layout, people, visibility, host rules, phase decisions and frozen slides>.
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
<Commit only owned paths with confirmed identity and required trailer, or no commit for read-only
and shared checkout unless granted the serialized Git writer slot.> Do not push or open a PR.
Reply in ≤10 lines: SHA, files, result, checks and skips, capture paths, blockers and added helpers.
Return required inline outputs separately.
```

## Pipeline

```mermaid
flowchart LR
  S[Layout scout] --> L[Coordinator: layout + scaffold --minimal]
  C[Context] --> R[Intent + evidence batches]
  I[Inventory] --> R
  R --> B[Three independent story pitchers] --> A[Story architect synthesizes] --> X[Metaphor scout tests simulations] --> G{Phase 4 gate}
  D[C4 summary] --> B
  L --> G
  G --> K[Theme designer] --> Y[Synth designer] --> H[Shell builder] --> P[Slide producers, up to four in parallel]
  P --> M[Serial merges and verification] --> E[Editors per band] --> N[Rank runner] --> Q[Rank reviewers per band] --> N2[Coordinator: store] --> V[Verifier]
  N2 -->|"below 75, or 75 to below 80 not eligible"| P
  N2 -->|"75 to below 80, fix names at most two criteria, no prior targeted fix"| T[Targeted fix] --> M
```

The coordinator merges after the theme, synth, shell and each producer; runs Editors, Rank runner and Rank
reviewers on the merged branch; sends change requests and slides below 80 to new producer children
(`story-rank-remake.md`
 Remaking the selected slides; an eligible near miss gets one targeted fix per §Near misses, any
other slide below 80 a full remake); then runs the Verifier and prepares the PR itself.
