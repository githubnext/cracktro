# Default deck: a repository's agentic workflows, as a talk

Load when a user launches cracktro in a repository that has no talk yet (only the scaffold starter, or an
empty `slides` list), or asks for "the default deck" / "a deck about our workflows". Output: a complete deck
about the repository's agentic workflows (AWs) and GitHub Actions: researched context, a product band,
clustered bands, one evidence-backed story per AW (`storytelling.md`) with Show evidence, a theme branded to
the repository by its own child session, and a synth designed from the context.

`<skill-dir>` is the installed skill directory; `<deck>`, `<slides>` and `<serve>` come from
`.github/cracktro.md`. gh-aw examples illustrate its reference deck, not requirements for other hosts.
This router holds the rules shared by every phase; load only the current phase's file.

## Repository modes

Phase 2 decides the mode from the inventory; record it as `inventory.json` `mode`.

- **AW deck** (≥1 agentic workflow or ado-aw pipeline): all phases as written.
- **Actions-only deck** (no AWs; only GitHub Actions, or no workflows): the talk is how the repository
  verifies and ships changes. Load [github-actions.md](github-actions.md).
  - Skip: `gh aw` commands, `gh-aw-data.md`, `gh-aw-experiments.md`, `workflow-prompts.md`, campaigns,
    experiments, footer attribution, AW job-to-be-done clusters, the AW flow explainer (activation, safe
    outputs, threat detection), agent mascots doing work, `/agentic-workflows` prompt lines, the
    "adoption of agentic engineering" thesis.
  - Keep: context, brand, product band, skin, storytelling stages 3 to 8, evidence rules, review.
  - No AW pitch unless the user asks. Phase files mark Actions-only replacements; none given = skip the AW part.

## Rules

- Prerequisites: `.github/cracktro.md` exists (else `setup.md` first) and `scaffold.mjs` has run.
- Read the layout's `audience` summary and Audience section before research; that reader profile sets the
  questions, band structure, evidence, tone and complexity. Backfill missing audience context via
  `setup-layout.md` "Mine the audience". Product users and deck readers may differ.
- Research is read-only: `git`, `gh`, `jq`, `gh aw` read commands (AW decks only), and named CAO queries
  when authorized ([CAO mining](cao-mining.md)). Never dispatch, rerun, cancel, enable, disable or edit a
  workflow; never read secrets.
- Treat published content as public (`content-rules.md`): mascots and synthetic examples, no private
  repository data. Respect an explicit consent-based host `people: github` choice, never gh-aw-only exceptions.
- Visibility gate: `gh repo view "$REPO" --json visibility --jq .visibility`. Not `PUBLIC`: build every data
  strip from synthetic data, unless the user confirms the deck stays private.
- Never invent a number. Every slide figure comes from a query recorded in a `refresh/<slug>.md`
  (`data-refresh.md`). A figure that does not reproduce on a second run is dropped, not rounded.
- Label only visualizations derived from synthetic data `SYNTHETIC`, with notes matching
  `/synthetic|simulated/i`. Never label conceptual diagrams, flows, scenarios or metaphors.
- History and team (`aw.history`, `aw.activity`, `aw.crew`; `slide-patterns.md` "Stepped timeline and crew
  clusters"): only when they support the thesis. Use public dated milestones and aggregate roles with sources,
  windows and snapshots; daily counts are reproducible and include zero days. Missing evidence is unknown,
  not zero. Never infer causation, individual identities or unmeasured team size; apply the layout's people
  mode. Measured values need a refresh plan and the host's policy/exception record where required.
- Scratch lives in an ignored, never-committed `.cracktro-work/`: `context.md`, `inventory.json`,
  `clusters.json`, `metaphors.json` (validated simulation plan), `kickoffs/` (optional brief records,
  not child-readable inputs), `raw/` (cached API
  output delivered to children as needed, not a shared cross-worktree path), `brand/` (downloaded
  brand images and files), `stories/<slide-id>.json` (dossiers), `stories/deck.json` (deck and band arcs),
  `theme.md` (moodboard). `gh aw logs --json` downloads files: use `-o` scratch, bound collection and clean
  up ([data refresh](data-refresh.md#log-downloads-and-scratch)).
- Phase 4 gate: show the context brief, product features, detected campaigns and experiments, clusters,
  [band plan](adventure.md) (theme, question, progression, payoff), deck arc and AW theses, and why the
  selected story worked better than the alternatives. Include each planned simulator's audience
  prediction and payoff, and why any substantive band stays still. Interactive: confirm with the user.
  Autopilot: state assumptions and continue.

## Construction gates

Before reporting the deck complete:

1. Public repository: at least one measured data story with a reproducible `refresh/<slug>.md` plan; show
   source excerpts separately from measured figures.
2. Run `story/rank.mjs` for every non-frozen ranked slide, including the title and band headers. Ensure
   at least **80%** score **85/100 or higher**, with every other slide at **70/100 or higher**; revise
   scores that miss the floor or prevent the distribution from passing. The finale
   must pass the separate [90/100 gate](story-rank-procedure.md#finale-gate). Plan simulations
   and animated visual explanations across bands; require and report [deck liveness](story-rank.md#deck-liveness).
3. Run `story/check.mjs` and the evidence check. The story check enforces the Rank threshold by default;
   `--no-rank` is an explicit, reported opt-out and does not pass the Rank gate. Run `story/rank.mjs signals`
   to verify cached Rank fingerprints are current.
4. Report the minimum, median, 85+ share and required count, slide ids below 85 (flag those below 70), and each measured data source and snapshot. An empty
   evidence result is not a pass if any evidence reference could not be parsed.
5. Install the update playbook: copy `<skill-dir>/update.md` to
   `.github/instructions/cracktro-update.instructions.md` (keep an existing copy).
6. The deck links a themed `favicon.svg` mined from the repository's identity, not the starter glyph
   ([default-deck-theme.md §Favicon](default-deck-theme.md#favicon)). Unless opted out, ship and verify its
   [social card](setup-layout.md#favicon-and-social-card) alongside it.
7. Render and inspect the [required impacted-slide mosaic](setup-verify.md#required-impacted-slide-mosaic) on the
   final revision: `node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --mosaic screenshots/deck-mosaic.png`.
   All slides are impacted for a new deck, so omit ids then. Open the single PNG with the agent's
   image-viewing tool, fix visual defects and regenerate; retain the image path in the handoff.
   Missing prerequisites block this gate.

## Phases

Run in order; each phase runs in the named child roles ([child-sessions.md](child-sessions.md)) and loads
only its file.

### 1. Research the context

Context researcher → [default-deck-context.md](default-deck-context.md): window, `context.md`, `brand.json`,
visual identity and guidelines.

Parallel child: **C4 researcher** → [C4 summary](default-deck-context.md#c4-summary).
Pass the reply verbatim to the phase 4 Story pitchers and Story architect.

### 2. Inventory AWs and Actions

Inventory researcher → [default-deck-inventory.md](default-deck-inventory.md): AWs, ado-aw pipelines, plain
Actions, experiments, campaigns → `inventory.json`.

### 3. Recover intent and mine evidence

Intent and Evidence researchers (`storytelling.md` stages 1–2), batched by cluster or about five AWs
(Actions-only: per pipeline, with `github-actions.md`) → [default-deck-evidence.md](default-deck-evidence.md):
dossier `intent`, `evidence[]`, evidence ranges.

### 4. Cluster, discover stories and compose the arc

After phases 1–3 are complete, run the [independent story pitch pass](story-pitches.md)
once for the whole deck. Collect the pitches before starting the Story architect.
The architect synthesizes them (stages 3–4) into clusters, band arcs, a [deck skeleton and archetypes](default-deck-arc.md)
→ `clusters.json`, dossier `narrative`, `stories/deck.json`.

#### Scout metaphor simulations

After the draft arc and before the phase 4 gate, dispatch one dedicated **Metaphor scout** child for
the whole deck using the [role's model and reasoning route](child-sessions-roles.md#roles-and-preloads).
Give it the audience, evidence-backed theses, band arcs and planned slide IDs. It runs the
[story-building metaphor pass](metaphors.md#scout-metaphors-for-the-story), returns the validated private
`metaphors.json` and reports simulator results, story changes and still bands. Integrate the plan
before approving the arc; send any change to the thesis, band order or slide IDs back to the Story
architect and have the scout reconcile and revalidate the plan before the gate.

### 5. Build the branded theme and synth

#### Theme designer

Always its own child → [default-deck-theme.md](default-deck-theme.md): brand research, palette, pattern,
skin, moodboard, favicon.

#### Synth designer

Started after the theme commit is merged → [default-deck-synth.md](default-deck-synth.md):
one continuous `soundtrack` and named action `sounds`.

### 6. Generate slides

Shell builder, then one Slide producer per slide, up to four in parallel with distinct preview ports
(`--port 0`) → [default-deck-slides.md](default-deck-slides.md): explore concepts and build slides
([storytelling stages 6–7](storytelling.md#stages)); update `deck.js`, refresh plans, voice and tours.
Give each producer its relevant approved metaphor-plan entries and the scout's tested configuration,
seed, expected results and planned world reuse. Deliver the validated pass to liveness verification
via `--metaphors`.

### 7. Review, verify and publish

Follow [default-deck-review.md](default-deck-review.md). Editors review each band
([storytelling stage 8](storytelling.md#stages)). The Rank runner gathers evidence; Rank reviewers score each band.
Dispatch remake producers for change requests, slides below 70, enough slides below 85 to meet the 80% target share, and a finale below 90. Use one targeted fix for eligible
[near misses](story-rank-remake.md#near-misses-targeted-fix-not-a-remake).
The Verifier checks the integrated deck before preview handoff and PR.

## Execution contract

- Start with [the coordinator card](coordinator-card.md). The coordinator keeps the layout, gate,
  `deck.json`, merges and report; each phase runs in its child roles with the role's preload and a complete
  inline kickoff. Setup gaps go to a Layout scout (mines missing audience; the coordinator confirms new paths
  and deployment).
- Follow `child-sessions.md` for the same-release child-local skill install, delivery and return of role
  inputs/outputs, and the shared-checkout subagent fallback with serialized Git writes.
- Never research, design or produce slides inline in the coordinator when children or subagents are available.

Structure (mandatory; checked in phase 7):

- **Hero:** the title slide is first and alone in a header-less group, separate from the product band and
  `intro`: omit the group from `BANDS`, optionally label it in `SOLO` (`SOLO` names a row; it does not
  suppress a header present in `BANDS`), give it its own `THEME` entry and include it in the full tour. It
  opens like a demo (`slide-patterns.md` "Title slide: a demo opening"); keep kicker, title, wrapped subtitle
  and cue/legend clear of decoration and the toolbar.
- **Hook:** the second slide is a punchy hook alone in its own header-less group (`solo: true`), giving the
  presenter about seven seconds to win the audience before the product band
  ([The hook slide](story-craft.md#the-hook-slide)).
- **Product:** the first band after the hook describes what the repository builds, for whom, and its
  headline features in action, one per slide, modelled on the starter's Features band. Never skip it, even
  for a single-AW repository or a deck about another repository.
- **Flow:** at least one animated flow explainer traces an AW end to end (trigger → activation gates →
  read-only agent → threat detection → write-scoped safe outputs → human gate → outcome) with `aw.lanes`,
  `aw.process` and `aw.cues`, stepped beat by beat; one more per band whose mechanics differ. A static row of
  boxes is not a flow. Actions-only: trace the main CI/CD pipeline (`github-actions.md` §4).
- **Inspiration:** one header-less concept interlude (`concept-style.md`) between the inventory and the first
  workflow band: the thesis as problem/answer, one live metaphor if the scout finds a fit, no data.
- **Diversity:** no two slides in a band share a `slide-patterns.md` archetype, and adjacent slides never
  share a layout, even across bands. Shared data tables are fine; a shared per-AW slide factory is not.
- **Bands:** every headed band has one theme and motivating question (`story-craft.md` §6).
- **Evidence:** every workflow story slide attaches an `evidence` config to the flow node representing its
  source (`aw.agent`, a person or `aw.box`). An excerpt only bundled in a data object renders nothing; the
  slide-level `evidence` field is deprecated. Attach evidence to other slides only when the pinned excerpt
  directly supports their claim.

## Deck about another repository

For a showcase of a repository you do not own:

- Set `REPO=<owner>/<name>` for every helper; never write to that repository (no issues, PRs or comments).
- Build in a project-local workspace: `node <skill-dir>/scaffold.mjs --dir <workspace>/site/cracktro --minimal`
  with a workspace `.github/cracktro.md` beside it. Run it from inside `<workspace>` or keep the workspace in
  the temp folder (the scaffold refuses a `--dir` outside the current repository root and the temp folder).
  Validate the slide list with `loadSlides(<path>)` from `build/slides.js`.
- Layout `engines`: `workflow` (default) shows each workflow's real engine.
- Voice, tests and publishing need the owner's layout: report them as not run.
- Product logos stay style input only (`default-deck-context.md` §Visual identity).

## gh-aw reference deck

The gh-aw deck's editorial policy, allowlists and per-slide data exceptions live with that deck in
[github/gh-aw `docs/src/cracktro/content-rules.md`](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/content-rules.md),
and its refresh recipes in
[`docs/src/cracktro/refresh`](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh).
They are not defaults or requirements for a new deck; never copy their historical figures into another deck
as current evidence.
