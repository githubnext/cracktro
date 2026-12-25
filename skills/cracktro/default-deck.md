---
keywords: default deck, first talk, repository modes, agentic workflows, phases, creative checkpoints, construction gates
---

# Default deck: a repository's agentic workflows, as a talk

Use for starter-only or empty `slides`, default decks and workflow talks. Cover GitHub Actions
and agentic workflows (AWs): context, product, clustered bands, one story with Show evidence per
AW (`storytelling.md`), dedicated brand child and optional sound design.

Use installed `<skill-dir>` and layout `<deck>`, `<slides>`, `<serve>` from `.github/cracktro.md`.
Load only the current phase's guide.

## Repository modes

Phase 2 → `inventory.json` `mode`.

- **AW deck** (≥1 agentic workflow or ado-aw pipeline): all phases as written.
- **Actions-only deck** (no AWs, even no workflows): show how repo verifies and ships.
  Load [github-actions.md](github-actions.md).
  - Skip: `gh aw` commands, `gh-aw-data.md`, `gh-aw-experiments.md`, `workflow-prompts.md`, campaigns,
    experiments, footer attribution, AW job-to-be-done clusters, the AW flow explainer (activation, safe
    outputs, threat detection), agent mascots doing work, `/agentic-workflows` prompt lines, the
    "adoption of agentic engineering" thesis.
  - Keep: context, brand, product band, skin, storytelling stages 3 to 8, evidence rules, review.
  - No AW pitch unless asked. Use Actions-only replacements; none → skip AW part.

## Rules

- Require `.github/cracktro.md` (missing → `setup.md`) and completed `scaffold.mjs`.
- Before research read the layout's `audience` summary and Audience section; backfill via
  `setup-layout.md` "Mine the audience". Tailor questions, bands, evidence, tone and complexity to
  readers, not assumed product users.
- Read-only research: `git`, `gh`, `jq`, `gh aw` (AW decks only), authorized named
  [CAO queries](cao-mining.md). Never dispatch, rerun, cancel, enable, disable or edit workflows.
  Never read secrets.
- Published = public (`content-rules.md`): mascots, synthetic examples, no private repo data.
  Honor explicit consent-based `people: github`; never import gh-aw-only exceptions.
- `gh repo view "$REPO" --json visibility --jq .visibility`. Not `PUBLIC` → synthetic strips
  only unless user confirms private deck.
- Never invent figures. Record each query in `refresh/<slug>.md` (`data-refresh.md`);
  rerun and drop nonreproducible figures rather than rounding.
- Label only visualizations derived from synthetic data `SYNTHETIC`, with notes matching
  `/synthetic|simulated/i`. Never label conceptual diagrams, flows, scenarios or metaphors.
- History/team (`aw.history`, `aw.activity`, `aw.crew`; `slide-patterns.md` "Stepped timeline and crew
  clusters") only for thesis support. Public dated milestones, aggregate roles, sources, windows,
  snapshots. Reproducible daily counts including zero days. Missing ≠ zero. Follow people mode;
  never infer causation, identities or team size. Measurements require refresh plan and applicable
  host policy/exception record.
- Ignore and never commit `.cracktro-work/`: `context.md`, `inventory.json`, `clusters.json`,
  `metaphors.json` (validated simulation plan), `kickoffs/` (optional coordinator records),
  `raw/` (deliver cached API output, never cross-worktree paths), `brand/` (downloads),
  `stories/<slide-id>.json` (dossiers), `stories/deck.json` (arcs), `theme.md` (moodboard).
  For `gh aw logs --json` downloads use `-o` scratch, bound collection and clean
  up ([data refresh](data-refresh.md#log-downloads-and-scratch)).
- Phase 4 gate (coordinator decision, not operator approval): present context, features,
  campaigns, experiments, clusters, [band plan](adventure.md)
  (theme, question, progression, payoff), deck arc, AW theses, choice over alternatives.
  Per simulator: audience prediction and payoff. Justify substantive still bands.
  Use [nonblocking checkpoints](creative-direction.md#decide-how-to-collaborate) throughout.

## Construction gates

1. Public repo → ≥1 measured story with reproducible `refresh/<slug>.md` plan. Separate excerpts from measurements.
2. Run `story/rank.mjs` on all non-frozen slides including title and band headers.
   Require at least **80%** at **85/100 or higher**, all at **70/100 or higher** and the separate
   [90/100 finale gate](story-rank-procedure.md#finale-gate). Revise failing slides, not scores.
   Plan simulations and animated explanations across bands; require and report [deck liveness](story-rank.md#deck-liveness).
3. Run `story/check.mjs` (Rank default), evidence check and `story/rank.mjs signals` (cache freshness).
   Report `--no-rank` opt-out; never Rank pass.
4. Report minimum, median, 85+ share and required count, ids below 85 (flag below 70), measured
   sources and snapshots. Unparsed evidence refs → empty result cannot pass.
5. Copy `<skill-dir>/update.md` → `.github/instructions/cracktro-update.instructions.md` unless present.
6. Link repo-themed `favicon.svg`, not starter glyph ([Favicon](default-deck-theme.md#favicon)).
   Unless opted out, ship and verify [social card](setup-layout.md#favicon-and-social-card).
7. Final [impacted-slide mosaic](setup-verify.md#required-impacted-slide-mosaic):
   `node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --mosaic screenshots/deck-mosaic.png`.
   New deck → omit ids. Built-in Bibliography and Ontology tiles are excluded
   automatically. Inspect PNG via image viewer, fix defects, regenerate. Hand off path.
   Missing prerequisites → block.

## Phases

Dispatch [child roles](child-sessions.md) in order. Load current phase only.

### 1. Research the context

Context researcher → [default-deck-context.md](default-deck-context.md): window, `context.md`, `brand.json`,
visual identity and guidelines.

Parallel **C4 researcher** → [summary](default-deck-context.md#c4-summary).
Relay verbatim to phase 4 pitchers and architect.

### 2. Inventory AWs and Actions

Inventory researcher → [default-deck-inventory.md](default-deck-inventory.md): AWs, ado-aw pipelines, plain
Actions, experiments, campaigns → `inventory.json`.

### 3. Recover intent and mine evidence

Intent and Evidence researchers (`storytelling.md` stages 1–2), batched by cluster or about five AWs
(Actions-only: per pipeline, with `github-actions.md`) → [default-deck-evidence.md](default-deck-evidence.md):
dossier `intent`, `evidence[]`, evidence ranges.

### 4. Cluster, discover stories and compose the arc

After phases 1–3 are complete, use the findings for the [creative interview](creative-direction.md#research-then-interview)
or infer the brief on autopilot. Run the [independent story pitch pass](story-pitches.md)
once for the whole deck. Collect the pitches before starting the Story architect.
The architect synthesizes them (stages 3–4) into clusters, band arcs, a [deck skeleton and archetypes](default-deck-arc.md)
→ `clusters.json`, dossier `narrative`, `stories/deck.json`.

#### Scout metaphor simulations

After the draft arc and before the phase 4 gate, dispatch one dedicated **Metaphor scout** child
for the whole deck per [role routing](child-sessions-roles.md#roles-and-preloads). Supply audience,
evidence-backed theses, band arcs and slide IDs. The [pass](metaphors.md#scout-metaphors-for-the-story)
returns the validated private `metaphors.json`,
simulator results, story changes and still bands. Return thesis, band order or ID changes to the
Story architect for revision and scout for revalidation. Integrate before the phase 4 gate.

#### Creative handoff

Check the full arc and band map. Dispatch the Theme designer for a
[storyboard and treatment comparison](creative-direction.md#preview-and-refine)
only. Review, refine and [finalize the contract](creative-direction.md#hand-off-to-production)
in `.github/cracktro.md` before phase 5. Announce autonomous production and continue.

### 5. Build the branded theme and synth

#### Theme designer

Always its own child → [default-deck-theme.md](default-deck-theme.md): implement the
chosen treatment using the preview moodboard, brand research, palette, pattern, skin and favicon.

#### Synth designer

Sound is secondary. With `--minimal`, skip this role and go straight from theme
to shell without changing the soundtrack or action sounds. Otherwise, if the
brief calls for custom audio, follow [default-deck-synth.md](default-deck-synth.md)
after merging the theme.

### 6. Generate slides

After the shell lands, [plan each batch with Rig](child-sessions-coordinate.md#rig-batch-planning).
One Slide producer per slide, up to four in parallel with distinct preview ports
(`--port 0`) → [default-deck-slides.md](default-deck-slides.md): explore concepts and build slides
([storytelling stages 6–7](storytelling.md#stages)); update `deck.js`, refresh plans, voice and tours.
Give each producer its relevant approved metaphor-plan entries and the scout's tested configuration,
seed, expected results and planned world reuse. Deliver the validated pass to liveness verification
via `--metaphors`.

### 7. Review, verify and publish

Follow [review guide](default-deck-review.md). Per band: Editors [stage 8](storytelling.md#stages),
Rank runner gathers evidence, reviewers score. Dispatch producers for requests, all below 70,
enough below 85 to meet 80% share and finale below 90. Eligible
[near misses](story-rank-remake.md#near-misses-targeted-fix-not-a-remake) → one targeted fix.
Verifier checks integrated deck before preview handoff and PR.

## Execution contract

- [Coordinator](coordinator-card.md) owns layout, gate, `deck.json`, merges and report.
  Setup gaps → Layout scout mines missing audience; coordinator uses [layout rules](setup-layout.md).
- `child-sessions.md`: full inline brief, role preloads, same-release local install, input/output
  transfer. Shared fallback → serialize Git writes.
- Children or subagents available → never research, design or produce slides inline.

Structure (mandatory; checked in phase 7):

- **Hero:** title first, alone without header. Omit from `BANDS`; `SOLO` only labels the row.
  Give it a `THEME` and full-tour stop. Follow `slide-patterns.md` "Title slide: a demo opening";
  keep kicker, title, wrapped subtitle and cue/legend clear of decoration and toolbar.
- **Hook:** second, header-less, `solo: true` ([seven-second hook](story-craft.md#the-hook-slide)).
- **Product:** always first band after hook, even for single-AW or external repos. Show what it
  builds, for whom, and one headline feature in action per slide (starter Features band).
- **Flow:** animate ≥1 AW end to end (trigger → activation gates → read-only agent → threat detection
  → write-scoped safe outputs → human gate → outcome). Step `aw.lanes`, `aw.process`, `aw.cues`.
  Different band mechanics → additional flow. Actions-only → main CI/CD (`github-actions.md` §4).
- **Inspiration:** one header-less concept interlude (`concept-style.md`) between the inventory and the first
  workflow band: the thesis as problem/answer, one live metaphor if the scout finds a fit, no data.
- **Diversity:** no two slides in a band share a `slide-patterns.md` archetype, and adjacent slides never
  share a layout, even across bands. Shared data tables are fine; a shared per-AW slide factory is not.
- **Bands:** every headed band has one theme and motivating question (`story-craft.md` §6).
- **Evidence:** every workflow story → attach `evidence` to source node (`aw.agent`, person or
  `aw.box`), not just data object or deprecated slide field. Other slides → only pinned excerpts
  directly supporting claim.

## Deck about another repository

- Set `REPO=<owner>/<name>` for every helper. Never write upstream (issues, PRs, comments included).
- Build in a project-local workspace: `node <skill-dir>/scaffold.mjs --dir <workspace>/site/cracktro --minimal`
  with a workspace `.github/cracktro.md` beside it. Run it from inside `<workspace>` or keep the workspace in
  the temp folder (the scaffold refuses a `--dir` outside the current repository root and the temp folder).
  Validate the slide list with `loadSlides(<path>)` from `build/slides.js`.
- Layout `engines`: `workflow` (default) shows each workflow's real engine.
- Voice, tests and publishing need the owner's layout: report them as not run.
- Product logos stay style input only (`default-deck-context.md` §Visual identity).

## gh-aw reference deck

Reference only: [gh-aw policy, allowlists and exceptions](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/content-rules.md),
[refresh recipes](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh).
Never adopt as defaults or reuse historical figures as current evidence.
