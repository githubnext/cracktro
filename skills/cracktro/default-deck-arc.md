---
keywords: default deck, phase 4, story arc, clusters, campaigns, band order
---

# Default deck phase 4: cluster, discover stories and compose the arc

Story architect after [independent pitches](story-pitches.md): apply [phase 4](default-deck.md)
§Rules and §Execution contract Structure. Run `storytelling.md` stages 3–4 → `clusters.json`,
dossier `narrative`, `stories/deck.json`. Coordinator gates.

Identify the changed C4 handoff. Claim only dossier-backed user gains; separate repo automation from features.

## Band order

Run [Adventure Design](adventure.md). Flag tests for [Metaphor scout](metaphors.md#scout-metaphors-for-the-story);
scout chooses worlds and engines. Example counts only.

Title → product → `intro` → inspiration → job-to-be-done bands → campaign bands → experiments band →
closing band → finale ([deck skeleton](#deck-skeleton)).

## Campaign bands

- One exclusive band (`group: "campaign-<slug>"`) per `inventory.json` `campaigns[]` entry.
  Keep orchestrator and workers together, outside job-to-be-done clusters.
- Header: display name or short outcome. Theme: outcome. Question: how does one orchestrator
  deliver across repos?
- Establisher: CAO policy → target selection/ranking → one-repo workers → review/live gate
  (`aw.lanes`, `aw.edges`, `aw.process`). Pin orchestrator `dispatch-workflow` and worker `safe-outputs`.
- Per worker: one slide, single-target job and measured outcome (Worker Reports, PRs, issues).
- Rollout: reached targets and `review`/`live` modes from `cao.json` and dispatches. Label `experimental`.
- Results: window dispatches, worker runs, outcomes. Sparse evidence → dispatch policy and roster only.
- Order by measured activity. Control repo → campaigns as workflow bands; cluster standalone AWs only.

## Experiments band

For verified in-flight experiments, add one `experiments` band before closing, after workflows/campaigns.
Show [trial, evidence and decision](gh-aw-experiments.md#3-build-and-refresh-the-band) even with pending
results. Keep workflows in their bands; never pool unlike trials. None: omit band; record discovery as
complete or blocked.

## Clusters

Cluster the remaining AWs by job-to-be-done: safe outputs first, then trigger, then name and description.

| Signal | Cluster (rename in the repository's vocabulary) |
|---|---|
| labels or comments on new issues/PRs, event trigger | Triage and intake |
| PR reviews or review comments | Review |
| scheduled `create-pull-request` | Continuous improvement |
| scheduled `create-issue` or discussions, reports | Research and reporting |
| tests, fuzzing, browsers, benchmarks | Quality |
| scanning, dependencies, firewall, threat findings | Security |
| docs or changelog edits | Docs |
| releases, deploys, incident follow-up | Release and operations |
| workflows that maintain workflows or instructions | Meta |

- Cluster → band (`story-craft.md` §6 Band size): AW slides plus supported flow, roster or result.
- Merge overlapping questions; split distinct ones. Optional depth under column head.
- Pipeline order: intake → review → improvement. >6 → strongest AW as `key`, rest `under` it (`mechanics-slides.md`).
- >~40 AWs → individual slides for highest measured active impact; rest on band roster.
  Label dormant/failing AWs on inventory.
- Few/none → keep title, hook, product, automation overview, flow and finale; cut repeats.
  Actions-only → replace campaigns, experiments, per-AW slides and proposals with pipelines
  (`github-actions.md` §5) or omit.
- Single AW → skip clustering. After product: input volume → steps and guardrails (prompt,
  safe outputs) → measured outcomes.

## Band headers

- Per `group`: name problem in `slides` `Band header (<band>):`. Record theme, dramatic question
  and last-slide answer in `deck.json`. Follow investigation (`story-craft.md` §6 Band shape).
- [Header template](mechanics-slides.md#band-header-template) only: `kicker` theme, `subtitle`
  problem, `question` arc question.
- [Entry/exit surveys](survey-design.md#when-to-ask) → first/last main-line scenes.
  Send producers paired prompts and reveal evidence.
- Titles render at about 150 px in a 960 px column: two or three short words (about 12 characters per line),
  e.g. "The pipeline", not "How a command runs".
- Keep normalized headings ≤32 characters. For longer headings cards and map prefer a nonempty
  `.kicker`; supply a meaningful short label. Search indexes the full heading.

## Stories and arcs

- Per AW: stages 3–4 (`story-craft.md`) → dossier patterns, thesis, limits, structure, devices,
  beats. Then band/deck arcs → `deck.json` (`story-craft.md` §6).
- Headline: one outcome claim. Kicker: workflow name. Order and transitions follow arcs over pipeline.
- Record archetypes in dossier `layout`, bands in `deck.json`. `story/check.mjs` rejects in-band
  repeats including identical `custom: <structure name>` layouts. Never rename to evade checks.
  Justify exceptions in band `layoutRepeats` (`{"<archetype or custom: name>": "<why>"}`);
  never repeat adjacent layouts.

## Deck skeleton

`deck.json` bands and slide ids; non-AW slides need no dossier. Headed bands follow the question;
title, hook, inspiration and finale are `solo: true`.

1. **Title**: solo demo opening (`group: "title"`; Structure Hero): repo name and thesis.
2. **Hook**: solo (`group: "hook"`), [seven seconds](story-craft.md#the-hook-slide).
   One true surprise at a glance; pay off later.
3. **Product band** (`product`, 3 to 5 slides; header named after the product or its promise, e.g.
   "Features"; theme "the product", question "what is <product> and what can it do?"):
   - What it is: the product in one picture, for whom and its job, from the README's first screen.
   - One slide per headline feature from the context brief, shown in action (live demo, animated
     illustration or moving diagram), each a different archetype.
   - The payoff: where the product fits (a user journey or its ecosystem), ending on why it needs the care the
     automation provides.
   - No workflow names or AW metrics.
4. **Opening band** (`intro`, 3 to 5 slides; theme "the setting", question "what does this repository need
   automated?"):
   - Context: the work the repository handles; measured activity strip.
   - Pain points the automation answers, measured where the window allows.
   - Project history and team, when they support the thesis (router §Rules).
   - Inventory, the payoff: every AW as a tile coloured by cluster, triggers on a 24 h clock (event vs
     schedule), counts.
5. **Inspiration**: solo (`concept-style.md`), problem/answer thesis, one scout-tested live
   metaphor. No fit → truthful still, never animation as model. No numbers or workflow names.
6. **How an AW runs**: first workflow Establisher. Trace representative AW with travelling token,
   one beat per stage. Swimlanes: activation → read-only agent → write-scoped safe outputs →
   human gate → merged/closed outcome. Pin `on:` + `safe-outputs:`.
7. **One band per cluster**: header → main line, distinct `slide-patterns.md` archetype per AW.
   Different mechanics (`workflow_run` repair, cross-repo handoff, slash-command dialogue) →
   own flow. Then campaigns (dispatch first), then experiments.
8. **Closing band** (theme "the fleet", question "does it hold together?"; 3 slides):
   - Hand-offs: where one AW's output is another's input (filed by A, assigned by B, fixed by the coding
     agent, reviewed by C), from shared labels, footers and triggers; a flow, not a table.
   - Guardrails: aggregate permissions, safe outputs, network and threat detection across the fleet, with
     evidence; with campaigns, add the CAO policy (scope, review versus live targets).
   - Results: window totals the per-AW refresh plans already measure (no new queries).
9. **Finale**: header-less coda. One punchy takeaway, memorable visual. Add gaps or next workflows
   only to sharpen next move. Allowed docs link secondary. Require
   [90/100 Story Rank](story-rank-procedure.md#finale-gate).
