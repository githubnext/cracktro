# Default deck phase 4: cluster, discover stories and compose the arc

The coordinator uses this guide to dispatch pitches and brief the Story architect
([default-deck.md](default-deck.md) phase 4; its §Rules and §Execution contract Structure apply).
The architect runs `storytelling.md` stages 3–4 and writes `clusters.json`, dossier `narrative` and
`stories/deck.json`. The coordinator holds the phase 4 gate.

Test the thesis against the C4 user journey. Which handoff does the workflow change?
Show what users gain only when dossiers support it. Don't present repo-only automation as a product feature.

## Independent story pitches

1. **Finish research first.** Wait for the context and C4 summary, inventory (including campaign and
   experiment findings), and all in-scope intent and evidence batches. Record known evidence gaps as
   limits; do not launch while background collection is still running.
2. **Fan out once per deck.** The coordinator starts three fresh, read-only Story pitcher child
   sessions in parallel using the [pitch roster](child-sessions-coordinate.md#model-and-reasoning).
   Give each the same audience, `context.md`, C4 summary, `inventory.json`, dossier evidence and
   limits via the child handoff. Assign a different lens to each: follow the audience's journey,
   explain how the system works, or lead with the strongest surprise or tradeoff. Each child
   summarizes the whole deck from its own lens, not one band. Give them no draft arc or peer replies.
3. **Collect before composing.** Each pitcher returns a short deck summary, hook and thesis,
   ordered questions or bands, payoff, and supporting evidence IDs and caveats. They do not gather
   more data, write files or edit slides. Collect the three replies before starting the architect;
   if dispatch is unavailable, use the child-session fallback and disclose reduced independence.
4. **Synthesize, don't vote.** Give the architect all pitches with the same evidence brief, without
   model labels. Reject claims the evidence cannot support, then compare audience fit, progression
   and payoff. Select or combine the strongest ideas into one coherent story; don't give every pitch
   its own band. Return the chosen angle, the meaningful rejected alternatives and why, and any
   remaining limits for the phase 4 gate.

## Band order

Run [Adventure Design](adventure.md) across the skeleton. Counts below are illustrative.

Title → product → `intro` → inspiration → job-to-be-done bands → campaign bands → experiments band →
closing band → finale ([deck skeleton](#deck-skeleton)).

## Campaign bands

- Every `inventory.json` `campaigns[]` entry gets its own band (`group: "campaign-<slug>"`); its
  orchestrator and workers leave job-to-be-done clustering. Never merge a campaign into another band or spread
  its AWs across bands.
- Header: the campaign's display name (or its outcome, within the header length rule); theme: the outcome;
  question: how one orchestrator carries that outcome across repositories.
- Plan from the evidence:
  - Dispatch flow (the band's Establisher): orchestrator selects and ranks targets within the CAO policy,
    dispatches workers that each act on one repository, ending at the review or live gate (`aw.lanes`,
    `aw.edges`, `aw.process`). Pin the orchestrator's `dispatch-workflow` and the worker's `safe-outputs`
    excerpts as evidence.
  - One slide per worker: its single-target job and measured outcome (Worker Reports, PRs, issues).
  - Rollout: targets reached and each target's `review` or `live` mode, from `cao.json` and dispatch runs;
    label `experimental` campaigns.
  - Results: dispatches, worker runs and outcomes over the window.
- With sparse evidence show the dispatch policy and roster; never pad.
- Order campaign bands by measured activity. In a control repository, campaign bands are the workflow bands;
  cluster only the remaining standalone AWs.

## Experiments band

With at least one verified in-flight experiment, add one `experiments` band after the workflow/campaign bands
and before the closing band. Tell the trial, evidence and decision story, even if results are
pending ([build the band](gh-aw-experiments.md#3-build-and-refresh-the-band)). Participating workflows stay in
their normal bands; never pool unlike experiments. None qualifies: omit the band and record whether discovery
was complete or blocked.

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

- Each cluster becomes a band (`story-craft.md` §6 Band size): its AW slides
  plus, where evidence supports them, a mechanism flow, a roster or a measured result.
- Merge overlapping questions; split distinct ones. Put optional elaboration under a column head.
- Inside a band, order AWs as a pipeline (intake before review before improvement). More than 6: make the
  strongest AW the column head (`key`) and hang the rest `under` it (`mechanics-slides.md`).
- Over about 40 AWs: per-AW slides for the active ones with the most measured impact; the rest go on the
  band's roster slide. Dormant and failing AWs appear on the inventory slide, honestly labelled.
- Few AWs or none: keep title, product, automation overview, flow explainer and finale; drop skeleton steps
  that would repeat one fact. Eight honest slides beat twelve padded ones. Actions-only: AW skeleton steps
  (campaigns, experiments, per-AW, AW proposals) → per-pipeline slides (`github-actions.md` §5) or drop.
- Single-AW repository: one story, not a fleet; skip clustering. After the product band, spend the bands on
  its front door (input volume), its steps and guardrails (prompt and safe outputs), then measured outcomes.

## Band headers

- Each band (`group`) has a header (`Band header (<band>):` in `slides`) naming the problem it solves. Its
  `deck.json` arc states the theme, the dramatic question and how the last slide answers it; slides follow
  the shape of the investigation (`story-craft.md` §6 Band shape).
- Render it with the [band header template](mechanics-slides.md#band-header-template): theme in `kicker`,
  problem in `subtitle`, the arc's question in `question`; no custom header slide.
- Plan [entry and exit surveys](survey-design.md#when-to-ask) with the first and last
  main-line scenes. Give their producers the paired prompts and the evidence for the reveal.
- Titles render at about 150 px in a 960 px column: two or three short words (about 12 characters per line),
  e.g. "The pipeline", not "How a command runs".
- Header cards and the slide map label a slide with its normalized heading, but a heading over 32 characters
  uses the slide's nonempty `.kicker` instead (no kicker: the full heading). Keep headings ≤ 32 characters
  or make the kicker a meaningful short label. Search still indexes the full heading.

## Stories and arcs

- Per AW, run stages 3–4 (`story-craft.md`): patterns, thesis, limits, structure, devices and beats in its
  dossier. Then compose each band's arc and the deck arc in `deck.json` (`story-craft.md` §6).
- Every slide's headline states one claim (an outcome, not the workflow name); the workflow name is the
  kicker. Band order and transitions follow the band arcs, not just the pipeline.
- Record each slide's archetype in its dossier `layout` and list the bands in `deck.json`: `story/check.mjs`
  fails when two slides in a planned band share an archetype. Name a `custom` layout
  (`custom: <structure name>`); two slides with the same custom name are a repeat; never rename to evade the
  check. Repeat a pattern only with a reason in the band's `layoutRepeats`
  (`{"<archetype or custom: name>": "<why>"}`), never on adjacent slides.

## Deck skeleton

`deck.json` bands and slide ids; non-AW slides need no dossier. Headed bands follow the question;
title, inspiration and finale are `solo: true`.

1. **Title**: its own solo band (e.g. `group: "title"`) per the router's Structure Hero rule: repository
   name and thesis, a demo opening. Nothing else shares its row.
2. **Product band** (`product`, 3 to 5 slides; header named after the product or its promise, e.g.
   "Features"; theme "the product", question "what is <product> and what can it do?"):
   - What it is: the product in one picture, for whom and its job, from the README's first screen.
   - One slide per headline feature from the context brief, shown in action (live demo, animated
     illustration or moving diagram), each a different archetype.
   - The payoff: where the product fits (a user journey or its ecosystem), ending on why it needs the care the
     automation provides.
   - No workflow names or AW metrics.
3. **Opening band** (`intro`, 3 to 5 slides; theme "the setting", question "what does this repository need
   automated?"):
   - Context: the work the repository handles; measured activity strip.
   - Pain points the automation answers, measured where the window allows.
   - Project history and team, when they support the thesis (router §Rules).
   - Inventory, the payoff: every AW as a tile coloured by cluster, triggers on a 24 h clock (event vs
     schedule), counts.
4. **Inspiration** (solo, header-less, `concept-style.md`): the thesis as problem/answer with one live
   metaphor from the repository's own context (e.g. "every red build is an unopened letter"). No numbers, no
   workflow names.
5. **How an AW runs**: the flow explainer opens the first workflow band as its Establisher. One
   representative AW traced end to end through swimlanes for the activation, agent (read-only tools) and
   safe-output (write-scoped) jobs, a travelling token and one stepped beat per stage, ending at the human
   gate and the merged/closed outcome. Pin its `on:` + `safe-outputs:` excerpt as evidence.
6. **One band per cluster**: header, then main-line slides, one per AW, each a different
   `slide-patterns.md` archetype. A band whose AWs work differently (`workflow_run` repair loop, cross-repo
   hand-off, slash-command dialogue) gets its own mechanism flow. Then the campaign bands, each opening on its
   dispatch flow, and the experiments band.
7. **Closing band** (theme "the fleet", question "does it hold together?"; 3 slides):
   - Hand-offs: where one AW's output is another's input (filed by A, assigned by B, fixed by the coding
     agent, reviewed by C), from shared labels, footers and triggers; a flow, not a table.
   - Guardrails: aggregate permissions, safe outputs, network and threat detection across the fleet, with
     evidence; with campaigns, add the CAO policy (scope, review versus live targets).
   - Results: window totals the per-AW refresh plans already measure (no new queries).
8. **Finale** (header-less coda): gaps (clusters without AWs, top pain points left), next workflows to add,
   the docs link the content rules allow.
