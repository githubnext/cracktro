# Default deck: a repository's agentic workflows, as a talk

Load when a user launches cracktro in a repository that has no talk yet (only the scaffold starter, or an
empty `slides` list), or asks for "the default deck" / "a deck about our workflows". Output: a complete deck
that tells the story of this repository's agentic workflows (AWs) and GitHub Actions: researched context,
a product band that shows what the repository is and what it does, clustered bands, one distinctive, evidence-backed story per AW (`storytelling.md`) with Show evidence, a
theme branded to the repository by its own child session, and a synth designed from the context.

`<skill-dir>` is the active installed skill directory; `<deck>`, `<slides>`
and `<serve>` come from `.github/cracktro.md`. Examples about gh-aw illustrate
its reference deck, not mandatory paths or content policies for other hosts.

## Repository modes

Phase 2 decides mode from inventory; record `inventory.json` `mode`.

- **AW deck** (≥1 agentic workflow or ado-aw pipeline): all phases as written.
- **Actions-only deck** (no AWs; only GitHub Actions, or no workflows): talk = how repo verifies + ships
  changes. Load [GitHub Actions guide](github-actions.md).
  - Skip: `gh aw` commands, `gh-aw-data.md`, `gh-aw-experiments.md`, `workflow-prompts.md`, campaigns,
    experiments, footer attribution, AW job-to-be-done clusters, AW flow explainer (activation, safe
    outputs, threat detection), agent mascots doing work, `/agentic-workflows` prompt lines, "adoption of
    agentic engineering" thesis.
  - Keep: context, brand, product band, skin, storytelling stages 3 to 7, evidence rules, review.
  - No AW pitch unless user asks.
  - Sections below mark Actions-only replacement; none given = skip AW part.

## Rules

- Prerequisites: `.github/cracktro.md` exists (else `setup.md` first) and `scaffold.mjs` has run.
- Read its `audience` summary and Audience section before research. Use that reader profile for the
  questions, band structure, evidence, tone and complexity; backfill missing audience context via
  `setup.md` "Mine the audience". Product users and deck readers may differ.
- Read-only research: `git`, `gh`, `jq`, `gh aw` read commands (AW decks only), and named
  CAO queries when authorized ([CAO mining](cao-mining.md)). Never dispatch, rerun,
  cancel, enable, disable or edit a workflow; never read secrets.
- Treat published content as public (`content-rules.md`): default to mascots
  and synthetic examples, with no private repository data. Respect an explicit
  consent-based host `people: github` choice, never gh-aw-only exceptions.
  Visibility gate: `gh repo view "$REPO" --json visibility --jq .visibility`. Not `PUBLIC`:
  build every data strip from synthetic data and label those visualizations `SYNTHETIC`, unless the user confirms the deck stays private. Do not label conceptual diagrams, scenarios or metaphors.
- Never invent a number. A figure on a slide comes from a query recorded in a `refresh/<slug>.md`
  (`data-refresh.md`); a synthetic data-derived visualization is labelled `SYNTHETIC` and its notes match
  `/synthetic|simulated/i`.
- Scratch goes to an ignored project-local `.cracktro-work/` (never committed): `context.md`, `inventory.json`,
  `clusters.json`, `kickoffs/` (optional brief records), `raw/` (cached API output delivered to children
  as needed, not a shared cross-worktree path), `brand/` (downloaded social preview,
  README images and brand files), `stories/<slide-id>.json` (dossiers)
  and `stories/deck.json` (deck and band arcs). `gh aw logs --json` downloads files:
  use `-o` scratch, bound collection, and clean logs
  ([data refresh](data-refresh.md#log-downloads-and-scratch)).
- Phase 4 gate: show the context brief, product features, detected campaigns and experiments, clusters,
  band plan (theme, question, 3 to 7 slides), deck arc and AW theses. Interactive: confirm with the user.
  Autopilot: state assumptions and continue.

## Construction gates

Before reporting the deck complete:

1. For a public repository, include at least one measured data story and its
   reproducible `refresh/<slug>.md` plan; show source excerpts separately from
   measured figures.
2. Run `story/rank.mjs` for every non-frozen slide, including the title and band
   headers. Store each score at **80/100 or higher** in `<slides>` and revise any
   lower-scoring slide before continuing.
3. Run `story/check.mjs` and the evidence check. The story check enforces the
   Rank threshold by default; `--no-rank` is an explicit, reported opt-out and
   does not count as passing the Rank gate. Run `story/rank.mjs signals` to
   verify cached Rank fingerprints are current.
4. Report the minimum, median and all sub-80 slide ids, along with each measured
   data source and snapshot. An empty evidence result is not a pass if any
   evidence reference could not be parsed.
5. Install the update playbook: copy `<skill-dir>/update.md` to
   `.github/instructions/cracktro-update.instructions.md` (keep an existing
   copy), so future agents update the deck the same way.
6. Confirm the deck links a themed `favicon.svg` mined from the repository's
   identity, not the starter glyph ([§5 Favicon](#5-build-the-branded-theme-and-synth)).

## Phases

| # | Phase | Output |
|---|---|---|
| 1 | Research the context and sniff the brand | `context.md` brief, `brand.json`, visual identity and guidelines |
| 2 | Inventory AWs, campaigns and Actions | `inventory.json` |
| 3 | Recover intent and mine evidence (`storytelling.md` stages 1–2) | dossier `intent`, `evidence[]`; evidence ranges in `inventory.json` |
| 4 | Cluster, discover stories, compose the arc (stages 3–4) | `clusters.json`, dossier `narrative`, `deck.json` (gate) |
| 5 | Build the branded theme, then the synth | `.cracktro-work/theme.md`; `SKINS`, `THEME`, `MUSIC`, `sound` in `deck.js`; themed `favicon.svg` |
| 6 | Explore concepts and generate slides (stages 5–6) | dossier `concepts[]`, `metaphor`; `deck.js`, `slides`, `refresh/<slug>.md`, voice |
| 7 | Review, verify and publish (stage 7) | dossier `review`, preview captures, tests, update instructions, PR |

## Execution contract

Follow [phases 1–4](#1-research-the-context) for research, inventory, evidence and the deck arc.
Use the phase 4 gate before production. Then read [phase 5](#5-build-the-branded-theme-and-synth)
for the branded theme and isolated sound, [phase 6](#6-generate-slides) for production and
[phase 7](#7-review-verify-and-publish) for editorial review, evidence, preview, tests and PR requirements.
Follow all seven phases. For active trials, use [gh-aw-experiments.md](gh-aw-experiments.md).

Start with [the coordinator card](coordinator-card.md) and load each phase as needed.
Run the phases as a coordinator with child sessions ([child-sessions.md](child-sessions.md)): this session
keeps the layout, gate, `deck.json`, merges and report; each phase's work runs in the child role the table
below names, with that role's preload list and a complete inline kickoff. Follow `child-sessions.md` for
the same-release child-local skill install, delivery and return of role inputs/outputs, and the
shared-checkout subagent fallback with serialized Git writes. Optional `.cracktro-work/kickoffs/`
records are not child-readable inputs. Never research, design or produce slides inline in the
coordinator when children or subagents are available.

| Phase | Child roles |
|---|---|
| Setup | Layout scout (mines missing audience from the repository; coordinator confirms new paths and deployment) |
| 1 | Context researcher |
| 2 | Inventory researcher |
| 3 | Intent and Evidence researchers, batched by cluster or about five AWs (Actions-only: per pipeline, with `github-actions.md`) |
| 4 | Story architect (the coordinator holds the gate) |
| 5 | Theme designer (always its own child: brand research, palette, pattern, skin), then Synth designer |
| 6 | Shell builder, then one Slide producer per slide, up to four in parallel with distinct preview ports (`--port 0`) |
| 7 | Editor per band, Rank runner and Rank reviewers per band, remake producers for change requests and sub-80 slides, then the Verifier |

When history or team composition supports the thesis, research public dated milestones and aggregate roles
with sources, windows and snapshots. Daily activity needs reproducible counts including zero days. Consider
`aw.history`, `aw.activity` and `aw.crew` via `slide-patterns.md` "Stepped timeline and crew clusters"; do not
infer causation, individual identities or unmeasured team size. Apply the layout's people mode and content
rules. Measured values need a refresh plan and a host-owned policy/exception
record where required; never append a new host's claims to gh-aw's historical
exception list. Label visualizations derived from synthetic data `SYNTHETIC`; leave conceptual visuals unlabelled.

Keep the title slide first and alone in a header-less group, separate from
the product band and `intro`; omit that group from `BANDS`, optionally label it in `SOLO`, give it
its own `THEME` entry and include it in the full tour. `SOLO` names a row; it
does not suppress a header present in `BANDS`. Every workflow story slide must attach an `evidence`
config to the flow node that represents its source (`aw.agent`, a person or `aw.box`), so clicking the node
opens the excerpt; an excerpt bundled in a data object alone renders nothing, and the slide-level `evidence`
field (top-right button) is deprecated. Attach evidence to other measured or source-backed slides only when the pinned excerpt directly
supports their claim. Each workflow slide needs its dossier, slide metadata, speaker notes, refresh plan for
measured data, and voice when available. Run both story checks, applicable refresh and evidence checks,
preview every evidence-backed slide and click each evidence node to verify the excerpt, and run layout-provided tests
and performance guard. Report unavailable validation; never invent evidence or dispatch workflows.

Structure (mandatory, reviewed in phase 7):

- Hero: the title slide is the only slide in its own band; it never shares a row with the product band or a header,
  and it opens like a demo (`slide-patterns.md` "Title slide: a demo opening").
  Keep kicker, title, wrapped subtitle and cue/legend clear of decoration and the toolbar;
  resize or wrap long names and move ornaments.
- Product: the first band after the title always describes the product the repository builds: what it is,
  for whom, and its headline features shown in action, one feature per slide (deck skeleton step 2). The
  starter deck's Features band is the model. Never skip it, even for a single-AW repository or a deck about
  another repository; the workflow bands only make sense once the audience knows what they keep running.
- Flow: at least one animated flow explainer shows how an AW runs end to end (trigger → activation gates →
  read-only agent → threat detection → write-scoped safe outputs → human gate → outcome) with `aw.lanes`,
  `aw.process` and `aw.cues`, stepped beat by beat. Add one per band whose mechanics differ (`workflow_run`
  repair loop, cross-repo hand-off). A static row of boxes is not a flow. Actions-only: flow explainer traces
  main CI/CD pipeline (trigger → jobs + `needs` → gates → write job → product), `github-actions.md` §4.
- Inspiration: one header-less concept interlude (`concept-style.md`) between the inventory and the first
  workflow band, stating the thesis as a problem/answer with one live metaphor and no data.
- Diversity: no two slides in a band share a `slide-patterns.md` archetype, and adjacent slides never share
  a layout, even across bands. Shared data tables are fine; a shared per-AW slide factory is not a design.
- Bands: every band with a header is one section with one theme and one dramatic question, told in 3 to 7
  main-line slides (`story-craft.md` §6 Band size). Never ship a one- or two-slide band; only header-less solo
  slides (title, inspiration, a standalone finale) stand alone.

<!-- instruction-prefix-end -->

## 1. Research the context

Goal: know what the repository builds, for whom and how it works, before counting anything.

```bash
. <skill-dir>/refresh/repo.sh
gh repo view "$REPO" --json name,description,repositoryTopics,primaryLanguage,languages,homepageUrl,visibility,createdAt,stargazerCount,licenseInfo
gh api "repos/$REPO/releases?per_page=5" --jq '.[] | {tag_name, published_at}'
gh api "repos/$REPO/labels?per_page=100" --jq '.[].name'
```

Read only what the brief needs: `README.md` (first screen), `CONTRIBUTING.md`, `AGENTS.md`,
`.github/copilot-instructions.md`, the docs landing page. Count activity for the window (default the last
30 days; keep the snapshot date). When the repository is archived (`isArchived`) or the default window is
empty, use the 30 days ending at the last push instead, label every such figure `historical` with its
dates, and frame the deck as a retrospective; never present those figures as current. Count merged PRs, opened and closed issues, bot-authored vs human-authored shares
(counts only, never names).

Before counting, qualify the repository ([repo analysis](repo-analysis.md) §2: fork, mirror, external
tracker, external merges, generated files, bots + agents). Maturity, Team shape and Pain points use its
§1 lenses and §3 commands; aggregates, window, snapshot; context, never credited to a workflow.

Write `context.md`, at most 15 lines:

- Product: one sentence; Product users; Domain; Maturity (age, release cadence); Team shape (counts).
- Deck audience: carry forward the layout's readers, goal, familiarity, prerequisites and expected depth;
  preserve sources and mark assumptions rather than independently guessing a different audience.
- Features: 3 to 5 headline, user-facing capabilities, each with its source (README section, docs page,
  release note) and how to show it in action; they become the product band.
- Pain points the automation answers (from labels, issue titles, CONTRIBUTING).
- Tone: three words consistent with the layout audience (for example calm, precise, playful).
- Visual motifs: three concrete images from the domain (for example circuit traces, tide charts, ledger
  lines); never logos or third-party marks.
- Sound mood: tempo, mode, texture (for example 92 bpm, dorian, soft pads with plucks).
- Thesis: one sentence the talk proves ("Agents keep <product> <promise> while the team <does what>").
- Brand: the product landing page and what `brand.json` found (primary, ramps, fonts); the visual identity
  (logos found, graphical style, branding-guidelines link and its usage rules); see below.

Sniff the product brand from its landing page: `homepageUrl`, else the product site the README or docs link
first (for an org of many repositories, the product's own site, for example `https://dotnet.microsoft.com/en-us/`).
Ask the user when no public landing page is evident; never guess one.

```bash
node <skill-dir>/refresh/brand.mjs "<landing-url>" > brand.json
```

It reads the page and up to four same-origin stylesheets, then reports `primary`, colour `ramps`
(`--<family>-primary|shade-N|tint-N` tokens), the most frequent chromatic `colors`, `fonts`, and a `skin`
seed: `base` and `pal` from the primary's darkest shades, `accents` and `uiAccent` from the lightest
readable ramp tint (or primary); unreadable ramps are dropped and `uiAccent` falls back to a contrasting
neutral. Each accent keeps 4.5:1 on the base. Keep `brand.json` with the deck data; rerun it when the site changes.

Then read the repository's own visual identity, downloading into the ignored `.cracktro-work/brand/` and
viewing each image (scratch only; never commit downloads):

```bash
mkdir -p .cracktro-work/brand
gh repo view "$REPO" --json openGraphImageUrl,usesCustomOpenGraphImage
curl -sL "<openGraphImageUrl>" -o .cracktro-work/brand/social-preview.png
gh api "repos/$REPO/readme" -H "Accept: application/vnd.github.raw" > .cracktro-work/brand/README.md
grep -oE '<img[^>]+src="[^"]+"|!\[[^]]*\]\([^)]+\)|<source[^>]+srcset="[^"]+"' .cracktro-work/brand/README.md
gh api "repos/$REPO/git/trees/HEAD?recursive=1" --jq '.tree[].path' \
  | grep -iE '(^|/)(brand|branding|logos?|press|media-?kit|style-?guide|trademarks?)([./_-]|$)'
```

- Social preview: when `usesCustomOpenGraphImage` is `true`, the maintainers' own card is the strongest brand
  signal; download and view it. When `false`, GitHub generated it: skip it.
- README images: download the logo and hero images (first screen, `<picture>` light/dark variants, banners;
  resolve relative paths against the default branch; skip CI and shields badges) and view them.
- Graphical style: from those images and the landing page, record the style in a few words (flat, isometric,
  pixel art, hand-drawn, 3D, photographic, line icons), its shapes and line weight, its illustration palette
  and any recurring character or motif. Let it steer the skin, pattern, concept metaphors and the product
  band's illustrations; match the style, never trace or redraw the artwork.
- Branding guidelines: look for brand, logo, press or media-kit, style-guide and trademark files or folders
  in the tree (when `truncated` is `true`, check `docs/`, `.github/` and `assets/` directly), then the README,
  docs and landing page for a brand, press or trademark page. Record the link and its rules (approved colours
  and fonts, logo clear space, minimum size, do-nots, permitted uses). Guidelines override what `brand.json`
  sniffed when they differ.
- Logos: a product logo appears on a slide only when found guidelines permit that use and the repository is
  the host's own (not a deck about another repository); use the approved file as published, unmodified,
  within its clear space and minimum size, and cite the guidelines link in the notes. Otherwise logos are
  style input only.

When history or team composition can support the deck thesis, record dated public milestones and aggregate
team roles with sources, windows and snapshot dates. For an activity grid, collect reproducible daily counts
including zero days and state what is counted. Missing history or team evidence is unknown, not zero; do not
infer individual identities or claim workflow causation from repository-wide activity.

## 2. Inventory AWs and Actions

Agentic workflows (`.github/workflows/*.md` with a sibling `.lock.yml`; skip `shared/`, imports and
README-like files):

```bash
gh aw list --json                                  # workflow, engine_id, compiled, labels, on, source
gh aw health --days 30 --json                      # runs and success rates per workflow
```

Azure DevOps agentic pipelines compiled by ado-aw (lock files starting with `# @ado-aw`) are not visible
to `gh aw`. Inventory and mine them with `ado-pipelines.md`, and add them to the same inventory.

Both need a local checkout of the target repository. When researching other repositories (a multi-repo
deck), clone them read-only into scratch, or fall back to the Actions API:
`gh api "repos/$OWNER_REPO/actions/workflows/<file>.lock.yml/runs?per_page=100&created=>=<date>"`. Record
each AW's repository slug in `inventory.json`; evidence permalinks may point at any of them
(`refresh/evidence.mjs` resolves each pin in its own repository).

From each source's front matter record: id, `name`, `description`, `on` (trigger kind: schedule, event,
slash command, label, manual; schedule in words), `engine`, `tools`, `safe-outputs` kinds, `permissions`,
`network`, `imports`, `source:` (upstream-managed), and the line ranges of `on:` and `safe-outputs:` for
evidence. Mark `status`: active (a run in the window), dormant, failing (success under 50%), uncompiled.

Plain Actions (`.github/workflows/*.yml` that are not `.lock.yml`): name, triggers, job count, notable
`uses:` (deploy, release, test, copilot-setup-steps). AW deck: conveyor agents ride on; one overview slide,
not one each. Actions-only deck: the subject; map with `github-actions.md` §1, §2 into `actions[]`.

No AWs at all (Actions-only mode, "Repository modes"):
- Talk = how repo verifies + ships. One band per pipeline role (verify, deliver, release, protect +
  maintain); one slide per pipeline worth explaining.
- Phase 3 per pipeline with `github-actions.md` §3, not per-AW mining.
- Animated flow explainer of main CI/CD pipeline replaces AW flow explainer (Structure).
- Finale = path of a change. AW-proposal slide only if user asks.
- Dynamic workflows (Dependabot, Copilot) in Actions API: list, never count as repo Actions.
- No workflows at all: keep context, product, finale; say so honestly.

### Experiments

For each GitHub repository in scope, follow [the experiments playbook](gh-aw-experiments.md).
Cross-check the deployed declarations and compiled locks against the live ledger; an empty ledger
alone does not rule out an active trial. Record lifecycle, coverage and sources in `inventory.json`
as `experiments[]` and keep the discovery status even when no entries qualify.

### Campaigns

A campaign is one outcome rolled out across many target repositories by an orchestrator AW that selects and
dispatches, plus one or more independently dispatchable worker AWs that each act on one dispatched target
([Central Agentic Ops](https://github.com/githubnext/gh-cao), `gh cao`). Detect campaigns after listing the AWs,
from parsed YAML and JSON (never by regular expressions or names alone), strongest signal first:

1. Policy: `.github/workflows/cao.json` `control-plane.campaigns.<slug>` with its `workers.<key>.workflow`
   slugs, `enabled`, `mode` (`review` or `live`), `max-repositories` and exact `targets`. Entries under
   `control-plane.workflows` are standalone workflows, not campaigns.
2. Imports: an AW importing `shared/control.md` with `with.campaign: <slug>` and `role: orchestrator` or
   `role: worker` (plus `worker: <key>`). `role: standalone` is not a campaign.
3. Package and ownership records: `<slug>/cao.json` (`campaign`, `orchestrator`, `workers`) beside an
   `aw.yml` (`name`, `icon`, `description`, `experimental`) in a catalog repository, or
   `.github/aw/campaigns/<slug>.json` in a control repository.
4. Without CAO: an orchestrator AW whose `safe-outputs.dispatch-workflow.workflows` lists sibling worker AWs
   that take a `target_repo` input. Record it as a campaign only when every listed worker exists.

Record each campaign in `inventory.json` as `campaigns[]`: `slug`, display `name` (the orchestrator's `name`,
or `aw.yml` `name`), `description`, `source` (the signal above and its file), `orchestrator`, `workers`
(`{ key, workflow }`), `enabled`, `mode`, `targets` (count, plus names only for public repositories),
`experimental`, and on each member AW `campaign: <slug>` and `role`. Mine campaign evidence in phase 3 from
the control repository: orchestrator runs and dispatches, worker runs per target, and Worker Report issues and
PRs found by the campaign and worker labels. Private target repositories appear only as counts.

The repository that hosts the campaigns is a control repository: its deck is a fleet of campaigns, never a
single-AW story, even when it has one campaign.

## 3. Recover intent and mine evidence

For gh-aw runs, use [the execution-data playbook](gh-aw-data.md) with `story-evidence.md`.
Collect through the gh-aw CLI as well as GitHub APIs: session quality, delivery, adoption, episodes,
recorded grades and independently measured outcomes can explain value beyond issue and PR counts.

When prepared CAO evidence is available, use [CAO mining](cao-mining.md) to compare campaign
baselines with individual attempts. Check that the retained window and targets match the deck's
scope before comparing with control-repository runs. Do not count the same attempt twice.

For in-flight experiments, mine variant assignments and observations using
[the experiments playbook](gh-aw-experiments.md#2-mine-current-results). Keep this evidence
separate from workflow-wide health or output totals.

Per active AW, run `storytelling.md` stages 1–2 (Intent and Evidence researcher child sessions; batch several AWs
per session, share `raw/`). Intent first (`story-intent.md`): it decides which signals below matter. Then, in
the window, attribute outputs by the workflow footer (`gh-aw-workflow-id: <id>`) in PR,
issue and comment bodies, never by fuzzy title alone:

- Runs: total, success rate (`gh aw health`).
- PRs: opened, merged, median open-to-merge; issues: opened, closed, closed by a merged PR; comments or
  reviews posted; labels applied. Keep only the 2 to 6 signals that answer the dossier's `intent.questions`,
  levelled as activity, outcome or impact (`story-evidence.md`); add health, episode, adoption and value
  reports where the intent calls for them.
- One concrete sample: the latest merged PR or closed issue, as counts and a shortened title (no number on
  the slide, no people).
- Prompt provenance: the creating session's first message (`workflow-prompts.md`), also the intent source
  when the workflow has no `intent:` front matter.
- Evidence: one excerpt per AW, 3 to 10 verbatim lines of `on:` plus `safe-outputs:` from its `.md` at a
  pinned SHA, `kind: "yaml"` (`refresh/evidence.md`).

Respect caps: search stops at 1,000 results, so window by date; batch `gh api` calls; cache raw JSON in
scratch. Any number that does not reproduce on a second run is dropped, not rounded.

Repository-wide signals a story needs (team shape, hotspots, dependencies, posture, adoption): collect with
[repo analysis](repo-analysis.md) §3, check §4 validity threats before a figure enters the ledger.

- The Actions runs list also caps at 1,000 per query: on busy event-triggered AWs, query one UTC day at a
  time (`created=<YYYY-MM-DD>`). `skipped` runs are pre-activation gates, not failures; report them apart.
  So are `startup_failure` (often fork pull requests: 0 jobs, never reached the agent) and `action_required`
  (awaiting a maintainer's approval). Classify every run as gated, startup failure, awaiting approval or agent
  ran, and compute success rates over agent runs only.
- `search/issues` hits the secondary rate limit after a few dozen calls: page REST
  `repos/$REPO/issues?state=all&since=<from>` instead, drop pull requests and filter `created_at` locally
  (`since` matches update time).
- Label and comment events: attribute by actor (`github-actions[bot]` for safe outputs) from
  `issues/<n>/events`; assignments made through another token are not the agent's.
- Single-AW repository: one story, not a fleet. After the product band, spend the bands (3 to 7 slides each) on its front door (input
  volume), its steps and guardrails (prompt and safe outputs), then measured outcomes; skip clustering.

## 4. Cluster, discover stories and compose the arc

If at least one in-flight experiment is verified, add one `experiments` band after the
workflow/campaign bands and before the closing band. Use [the experiments playbook](gh-aw-experiments.md#3-build-and-refresh-the-band)
to tell the trial, evidence and decision story in 3 to 7 slides, even if results are pending.
Leave participating workflows in their normal bands; do not pool unlike experiments.
If none qualifies, omit the band and record whether discovery was complete or blocked.

Campaigns first: every campaign in `inventory.json` `campaigns[]` gets a dedicated band (`group:
"campaign-<slug>"`), and its orchestrator and workers leave the job-to-be-done clustering below. Never merge
a campaign into another band or spread its AWs across bands. Its header is the campaign's display name (or
its outcome, within the header length rule), its theme is the outcome, and its question is how one
orchestrator carries that outcome across repositories. Plan 3 to 7 main-line slides from the evidence:

- Dispatch flow (the band's Establisher): orchestrator selects and ranks targets within the CAO policy, then
  dispatches workers, each acting on one repository, ending at the review or live gate (`aw.lanes`,
  `aw.edges`, `aw.process`). Pin the orchestrator's `dispatch-workflow` and the worker's `safe-outputs`
  excerpts as evidence.
- One slide per worker: its single-target job and its measured outcome (Worker Reports, PRs, issues).
- Rollout: targets reached and each target's `review` or `live` mode, from `cao.json` and dispatch runs;
  label `experimental` campaigns.
- Results: dispatches, worker runs and outcomes over the window.

A campaign with more than 7 slides splits into bands by worker. One whose evidence cannot support 3 slides
(for example a disabled campaign with no runs) stays its own band with the dispatch flow, its workers on one
roster and the rollout policy; never pad it. Campaign bands come after the job-to-be-done bands, before the
closing band, ordered by measured activity. In a control repository, campaign bands are the workflow bands;
cluster only the remaining standalone AWs.

Cluster the remaining AWs by job-to-be-done, from safe outputs first, then trigger, then name and
description:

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

- 3 to 7 clusters, then plan each as a band of 3 to 7 main-line slides (`story-craft.md` §6 Band size): its AW
  slides plus, where the evidence supports them, a flow slide for its mechanism, a roster or a measured result.
  A cluster that yields fewer than 3 slides merges into the neighbouring band whose question it answers (or a
  "More workflows" band with a real question of its own); never pad a band with a slide the evidence does not
  support. A cluster that yields more than 7 splits into two bands with separate questions, or hangs the rest
  under a column head (below).
- Each cluster is a band (`group`) with a header (`Band header (<band>):` in `slides`) naming the problem it
  solves; its `deck.json` arc states the band's theme, the dramatic question it opens and how its last slide
  answers it, and its slides follow the shape for its size (`story-craft.md` §6 Band shape). Render the header with
  the band header template (`mechanics-slides.md` §Band header template): put the theme in `kicker`, the problem in
  `subtitle` and the arc's dramatic question in `question`, instead of designing a custom header slide. Header titles render at about 150 px in a 960 px column: keep them to two or three short words
  (about 12 characters per line), e.g. "The pipeline", not "How a command runs". Inside a band, order AWs as a pipeline (intake before review before improvement) and, for more than
  6, make the strongest AW the column head (`key`) and hang the rest `under` it (`mechanics-slides.md`).
  Band-header cards and the slide map use the normalized heading as their label, except that a heading longer
  than 32 characters uses the slide's nonempty `.kicker` text instead. Keep headings at 32 characters or fewer
  when the heading should appear there, or make the kicker a meaningful short label. Without a nonempty kicker,
  the full heading is used. Search still indexes the full heading.
- Over about 40 AWs: per-AW slides for the active ones with the most measured impact; the rest appear on the
  band's roster slide. Dormant and failing AWs appear on the inventory slide, honestly labelled.
- Few AWs or none: keep the title, the project, the automation overview, the flow explainer and the finale,
  and drop skeleton steps that would repeat one fact. Eight honest slides beat twelve padded ones.
  Actions-only: AW skeleton steps (campaigns, experiments, per-AW, AW proposals) → per-pipeline slides
  (`github-actions.md` §5) or drop.

Per AW, run stages 3–4 (`story-craft.md`): patterns, thesis, limits, structure, devices and beats in its
dossier. Then compose each band's arc and the deck arc in `deck.json` (`story-craft.md` §6). The skeleton
below is the default deck arc; per-AW slides take their headline from the thesis.

Deck skeleton (`deck.json` bands and slide ids; non-AW slides need no dossier). Every band below with a header
holds 3 to 7 main-line slides; the title, inspiration and finale are `solo: true` punctuation:

1. Title (its own `solo: true` band, e.g. `group: "title"`, absent from `BANDS`,
   with its own `THEME` and optional `SOLO` label): repository name and thesis,
   designed as a demo opening (`slide-patterns.md` "Title slide: a demo opening").
   Nothing else shares its row; the product band starts next.
2. Product band (`product`, 3 to 5 slides; header named after the product or its promise, e.g. "Features";
   theme "the product", question "what is <product> and what can it do?"), modelled on the starter deck's
   Features band:
   - What it is: the product in one picture, for whom and the job it does, from the README's first screen.
   - One slide per headline feature from the context brief, shown in action (a live demo, an animated
     illustration or a moving diagram of the feature working), each a different archetype; label a visualization
     `SYNTHETIC` only if it is derived from synthetic data.
   - The payoff: where the product fits (a typical user journey or the ecosystem around it), ending on why it
     needs care that the automation provides.
   No workflow names or AW metrics here; this band is about the product, not its automation.
3. Opening band (`intro`, 3 to 5 slides; theme "the setting", question "what does this repository need
   automated?"):
   - Context: the work the repository handles; measured activity strip.
   - Pain points: the problems the automation answers (labels, issue titles, CONTRIBUTING), measured where the
     window allows.
   - Project history and team, when they support the thesis (below).
   - Inventory, the payoff: every AW as a tile coloured by cluster, triggers on a 24 h clock (event vs
     schedule), counts.
4. Inspiration (`solo: true` header-less interlude, `concept-style.md`): the thesis as a problem/answer statement
   with one live metaphor drawn from the repository's own context (e.g. "every red build is an unopened
   letter"). No numbers, no workflow names; it is the breath before the bands.
5. How an AW runs (flow explainer), opening the first workflow band as its Establisher: one AW, ideally the
   most representative, traced end to end through
   swimlanes for the activation, agent (read-only tools) and safe-output (write-scoped) jobs, with a
   travelling token and one stepped beat per stage, ending at the human gate and the merged/closed outcome.
   Pin its `on:` + `safe-outputs:` excerpt as evidence.
6. One band per cluster: header (problem and question), then 3 to 7 main-line slides, one per AW, each a different archetype from
   `slide-patterns.md` (see phase 6). A band whose AWs work differently (a `workflow_run` repair loop, a
   cross-repo hand-off, a slash-command dialogue) gets its own flow slide for that mechanism.
   Then one dedicated band per campaign (above), opening on its dispatch flow.
7. Closing band (theme "the fleet", question "does it hold together?"; 3 slides):
   - Hand-offs: where one AW's output is another's input (an issue filed by A, assigned by B, fixed by the
     coding agent, reviewed by C), from shared labels, footers and triggers; draw it as a flow, not a table.
   - Guardrails: aggregate permissions, safe outputs, network and threat detection across the fleet, with
     evidence; with campaigns, add the CAO policy (scope, review versus live targets).
   - Results: window totals that the per-AW refresh skills already measure (no new queries).
8. Finale (header-less coda): gaps (clusters without AWs, top pain points left), next workflows to add, the
   docs link the content rules allow.

Record each slide's archetype in its dossier `layout` and list the bands in `deck.json`: `story/check.mjs`
fails when two slides in a planned band share an archetype. A `custom` layout must be named
(`custom: <structure name>`), and two slides with the same custom name count as a repeat; never rename one to
evade the check. Repeat a pattern only with a reason in that band's `layoutRepeats`
(`{"<archetype or custom: name>": "<why>"}`), and never on adjacent slides.

Every slide states one claim as its headline (an outcome, not the workflow name); the workflow name is the
kicker. Band order and transitions follow the band arcs, not just the pipeline.

Where they support the arc, add a project-history slide and a team slide near Context. Choose evidence-backed
milestones, not a mandatory list of releases; show team roles and agents without implying an unmeasured team
size, ownership or contribution. If the evidence is insufficient, omit the slide or use a visualization derived from
synthetic data and label it `SYNTHETIC`; a conceptual illustration needs no label.

## 5. Build the branded theme and synth

Every cracktro must look like the repository it is about, not like the starter. The starter's `night` look
(green accents over a square grid on a green-black canvas) and the GitHub green hero ramp are GitHub's
own identity: they are a neutral fallback, never the default answer for another product.

### Theme designer: a dedicated child

The coordinator always gives the theme its own child session (`child-sessions.md`, Theme designer); never
fold it into the Context researcher, the Synth designer or the Shell builder, and never design it inline.
The child receives `context.md`, `brand.json` and `.cracktro-work/brand/` and then does its own background
research before choosing a single colour:

1. **Identity sources.** Re-read the phase 1 sources and go further: the landing page and docs site (view
   them, not just their CSS), `node <skill-dir>/refresh/brand.mjs` on every product page that differs from
   the landing page (docs, playground, blog), the owner's avatar (`gh api "users/<owner>" --jq .avatar_url`),
   the custom social preview, README logo and hero images (both `<picture>` variants), favicons and
   `manifest.json` theme colours, brand, press or style-guide pages and their rules, release banners and
   conference talks or videos the README links. Download into `.cracktro-work/brand/` and view each image.
2. **Palette.** Pick the product's hero hue from the guidelines, else the logo, else the sniffed primary,
   else the domain's visual motifs (`context.md`), in that order. Build one ramp of that hue for
   `accent`, `--ui-accent`, the title gradient and `pal` glows, and a canvas `base` tinted toward it
   (a very dark shade of the hero hue, or of its complement when the logo sits on that). Note each hex and
   where it came from. When the brand is monochrome, take the hue from the logo's background, the docs'
   link colour or the domain motif; do not fall back to green.
3. **Background.** Choose `pattern`, `cell`, `ang`, `glow`, `drift` and `blend` from the graphical style
   and motifs: structured or infrastructure `grid`; data or science `dots`; security or compliance
   `cross`; writing or docs `lines`; calm or minimal `none`. Angle and `cell` echo the motif (diagonal for
   motion, wide cells for calm, dense for precision). `grid` at the starter's cell is a choice to justify,
   not a default.
4. **Distinctness check.** Compare the first skin against the starter `night` look and against the decks
   in other repositories the coordinator names, if any: it differs in canvas hue, accent hue and at least
   one of `pattern`, `cell` or `ang`. A GitHub-owned product with a green identity may keep green; it
   still needs its own pattern, glows and type.
5. **Moodboard.** Write `.cracktro-work/theme.md` (at most 20 lines): sources visited with links, the
   hero hue and ramp with each hex's origin, canvas, pattern and motion choices with their reason, fonts
   and licences, guideline rules followed, the favicon's mark, colours and their sources, and what was
   rejected (for example "green grid: starter default, not the brand"). Return it inline to the coordinator.
6. **Favicon.** Always ship a themed `<deck>/favicon.svg`, mined from the same research, and never keep
   the starter's green prompt glyph unless it is the product's identity. Start from the repository's own
   icon sources in `.cracktro-work/brand/`: favicons on the landing page and docs site (`<link rel="icon">`,
   `apple-touch-icon`, `manifest.json` `icons` and `theme_color`), then the README logo, the owner's
   avatar and the social preview. When the branding guidelines permit it (phase 1 Logos), redraw a
   simplified version of the product's mark as a small SVG; otherwise draw an original glyph from the
   domain motif (`context.md`) or the product's initial in the deck's display font, never a third-party
   mark. Fill a rounded square with the skin's canvas `base` and draw the glyph in the hero hue (light
   deck: pale `base`, dark `accent[2]`); the glyph needs at least 3:1 contrast against the fill and must
   stay legible at 16 × 16. Hand-write the SVG with a `viewBox`, no scripts, external references,
   embedded rasters or fonts (convert letters to paths), and keep it under 2 KB. Check that `index.html`
   and `og.html` link it with `<link rel="icon" href="./favicon.svg" type="image/svg+xml">`, adding the
   link when it is missing, and match the `og.html` card's tokens to the skin.

Then build the skin (`brand.md`, `theme.md`): one skin derived from the research, first in `SKINS`, named
after the product, plus band `THEME`s, tokens and loader colours that carry it.

- Brand: `skin.base` and `skin.pal` set the dark canvas and glows, `skin.uiAccent` the chrome `--ui-accent`
  and title gradient hue; band accents come from `skin.accents`, matched to the semantic hues (`brand.md`),
  and never red against green for opposing states. The brand tints the deck; it does not replace the rules:
  neutral text, one accent hue per slide, no product mascots, and no product logo or mark unless its
  branding guidelines permit it (phase 1 Logos). Follow the graphical style and branding guidelines recorded
  in `context.md`.
- Fonts: use a sniffed family only when it is OFL or similarly licensed and you ship it with its licence
  under the deck's `fonts/`; otherwise keep Mona Sans and Monaspace.
- Keep a neutral fallback skin (the starter's) second in `SKINS` for projectors and print.
- Title, intro and finale bands carry the product's hero hue, not the starter's green; other bands take one
  accent hue each, from the brand ramp where it fits and from the semantic hues where colour carries
  meaning; neutral text; titles `#f0f6fc` or a single-hue gradient of the hero hue.
- Make the background pattern vary with the brand too: the skin's `dark` layer sets the pattern for every
  band unless a band's meaning calls for its own (for example `cross` on a security band).
- A light deck only when the author chose `scheme: "light"`: put the brand in the skin's `light` layer (pale
  `base`, light `pal`, dark `accent[2]`), titles `#1f2328`, and the light palette (`brand.md`, `theme.md`
  Light decks and colour schemes). For `scheme: "auto"`, keep the brand in `dark` and check the derived light
  mode; add `light`, `lightThemes` or `lightTokens` where the derived colours miss the brand.
- Check contrast with the `theme.md` command; never red against green for opposing states.
- Verify with `theme.md` Verify: capture the title slide, one dark band and one light band in the new skin,
  view them next to a starter capture and redo the palette or pattern when they read as the same deck.
  Commit the skin and themes; reply with the moodboard and the captures' locations.

### Synth designer

A separate child, started after the theme commit is merged, with `context.md`'s sound mood and the
moodboard's tone.

Synth: the tutorial ships a declarative `CracktroDeck.synth` example; replace or
adapt it to the context rather than assuming a silent starter. Prefer
`synth({ music, sounds })` in a deck.js
`// ---------- sound: <summary> ----------` section and pass it to
`create({ sound })`. A custom sound implementation must satisfy `Sound` in
`runtime.d.ts` (required `muted`, `toggle`, `cut`, `techno`, `slide`, `touch`,
`step`; optional `theme`, `unlock`, `clock`, `notify`, `ui`).
`synth` ships the break timer's `clock` (a tick-tock each second and a chime at
zero); pass `clock: false` to drop it.

- One WebAudio context created on the first gesture; a persistent `master` gain into a compressor and delay;
  a per-slide `out` bus that `cut()` fades and replaces, so themes never leak (`mechanics-styling.md`, Audio
  isolation). Respect the mute state the runtime persists.
- `MUSIC`: one short loop per band from the sound mood (tempo, mode, texture); `title` and `finale` themes
  bookend; each band's `THEME.prog` shifts semitones along its slides so the band evolves.
- Map moods: calm or mature, slow pads, major or lydian; fast-moving, arpeggios, minor pentatonic; security,
  low drone with sparse bells; playful, square-wave plucks. Volume low; no samples, no fetched audio.
- Techno: `CracktroDeck.synth` ships a built-in techno bed; set a slide's `techno` level (0..1) for an
  acceleration or celebration moment, sparingly; it rolls on until a slide without it.

## 6. Generate slides

Per AW, run stage 5 (`story-delight.md`): at least three concepts, one selected, its metaphor expressed
through slide mechanics. Check the deck inventory (`node <skill-dir>/story/check.mjs --inventory
".cracktro-work/stories"`) before selecting, so no two slides share a metaphor world. Measured slides
also follow `story-delight.md` "Data slides: visualization concepts": three materially different
visualizations, scored under the layout's `visualization` preference against the visualization inventory, and
the shipped encoding written into the slide's `#### Visualization` field (`visual-language.md`).
Before selecting the concept, record its [data delivery choice](data-refresh.md#choose-snapshot-or-live-at-design-time)
in the refresh plan. If live, design an updateable region for the supplemental data and keep the
claim-bearing snapshot intact. Include the authenticated query registration in the production handoff.

Keep the data in one `AW` table (one row per slide: id, cluster, thesis, trigger, engine, safe outputs,
`MEAS` numbers, window, snapshot, sample, evidence config) so refresh skills edit rows, never layout code.
Do not render the rows through one shared layout: each row names its selected concept's builder (its own
layout, steps and motion), and two slides that differ only in their data are the anti-pattern this deck must
avoid. Share small parts (kicker, measured strip, evidence config) through helpers, not whole slides.

Choose archetypes per band before writing code: list the band's slides with a different `slide-patterns.md`
archetype each (for example a Code ↔ consequence split, then a Measured chart, then a Scenario console) and
vary the step engine too (stepped beats, scrub, click-to-explore, race). Before reaching for a box diagram,
check whether the AW's mechanism is the story: then it is a flow slide.

Every AW slide carries:

1. Kicker (workflow name, trigger chip, engine) and the thesis headline. The headline tells the story; the
   kicker holds the exact workflow or feature name as users would search for it (`data-stories.md` "Kicker
   names the feature").
2. Its selected concept's body (archetype from the dossier `layout`), in the AW's cluster accent.
3. Measured strip: `MEASURED · <WINDOW> · snapshot <date>` plus 2 to 4 numbers, or label a strip derived from synthetic data `SYNTHETIC`.
   When the snapshot is the window's end, shorten it to `MEASURED · <start> → <end> (snapshot)` and keep the
   tag on one line (`white-space: nowrap`); a date split across lines reads as two facts.
4. Pinned `evidence:` configs on the flow nodes that represent their sources (the agent, the safe output it
   writes); verify each node opens its excerpt in preview. Bundling an excerpt without passing it to a node
   is not sufficient, and the slide-level `evidence` field is deprecated. Optional
   `/agentic-workflows` prompt line.

Flow slides explain, they do not decorate. Build them with `aw.lanes` (one lane per job: activation, agent,
detection, safe outputs; a human lane for the gate), `aw.process` (stage boxes and edges) and `aw.cues`
(one beat per Right/Space: a token travels the edge, the active stage lights up, a caption says what happens
and why, e.g. "the agent can only read; the write happens in a separate job with its own token"). Show the
permission boundary between the read-only agent job and the write-scoped safe-output job, the threat
detection checkpoint, and where a human approves. A one-line row of static boxes fails review.

Icons: use only names in the runtime's `aw.icons` (check `Object.keys(CracktroDeck.aw.icons)` in preview);
an unknown name throws when the slide builds. See `mechanics-diagrams.md` for the
accepted names and `AwIconName` type, and `mechanics-styling.md` for the reserved CSS namespace. Do not invent
Octicon names from another library. The runtime `h()` sets attributes as properties when they
exist on the element; build SVG children with `s(tag, attrs, ...children)`. Set CSS variables as attributes or inside `style`
(`h("div", { "--w": "40%" })` or `style: { "--w": "40%" }`). `aw.svg` and `aw.iconSvg` output carries no
width or height: put it in a sized wrapper (`span` with explicit px, inner `svg { width: 100%; height: 100% }`)
or it fills its container.

For a history or team story, use the runtime patterns in `slide-patterns.md` "Stepped timeline and crew
clusters": `aw.history` for dated milestones, optionally synchronized with `aw.activity` for daily counts,
and `aw.crew` for grouped roles and engines. Choose them only when they clarify the thesis. Follow the
layout's people mode and `content-rules.md`; for gh-aw, use mascots and never real identities. Measured
timelines, activity counts and crew sizes need reproducible sources, windows, snapshot, refresh plan and
content exception; otherwise label a data-derived visualization `SYNTHETIC`. Do not label conceptual diagrams, scenarios or flows.

For every slide, in the same change:

- `slides` section: Heading `{#id}`, Notes (`illustrative` only when notes disclose synthetic data-derived visuals, otherwise empty), Summary, Keywords (workflow id,
  trigger, safe outputs, cluster, `show evidence`), Captions.
- Speaker notes per `speaker-notes.md`; a "Measured:" sentence names the window.
- `refresh/<slug>.md` (and optional read-only helper) for each measured strip, with the dossier in its
  `## Story` block at `review.stage: plan` pending the phase-7 Editor's capture review, plus the host's refresh index and measured-data
  policy/exception record when required.
- Evidence permalinks pinned with `refresh/evidence.mjs`; the test allowlist when tests exist.
- Voice clip when the layout marks voice available (`voice.md`).
- `TOURS`: `short` (title, the product band's what-it-is slide and one feature, context, inventory,
  inspiration, the flow explainer, one AW per band, finale) and
  `full`; include the solo title and inspiration groups explicitly in `full`. List `short` stops as
  content slide ids in `slides`, never `bands` or band header ids: a band named in `bands` brings its
  header slide along, and a short tour should not spend stops on band titles (`mechanics-ui.md` §Tours).

Replace the scaffold's starter slides; keep `index.html` meta pointing at the layout's `url`.

## 7. Review, verify and publish

- Keep captures on disk. Editors inspect every step and compare slides within their band;
  rank reviewers confirm scores on rendered frames. Return text findings and paths, not images.
- Editorial review (`story-review.md`) per slide in a fresh Editor session, then the deck pass; apply its
  change requests. `node <skill-dir>/story/check.mjs ".cracktro-work/stories"`
  and `node <skill-dir>/story/check.mjs` (host dossiers and persisted `refresh/`
  blocks) report the expected sources. After the Editor records `review.stage: slide`,
  `node <skill-dir>/story/check.mjs --publish` requires that review and must exit 0.
  Automatic dossier discovery tries configured layout `stories`, `<deck>/stories`,
  then `<root>/.cracktro-work/stories`, skipping empty directories, and also includes
  story blocks in `<deck>/refresh`; an explicitly configured missing source is an error.
  For a deck without a host layout,
  use `node <skill-dir>/story/check.mjs --deck <deck>`. Check the printed absolute source paths.
  With slide metadata and `deck.json`, the checker also warns about unknown band slide IDs and checks
  title (first slide)/finale (last slide, plus `finale`/`finale-*` IDs) solo bands.
  Bundled skill examples are not the host's story inventory.
- Every new slide must earn a story rank of at least **80/100** before publishing
  the deck. Judge the rendered slides using [the story rank procedure](story-rank.md#procedure),
  revise and re-rank any slide below 80, and store the passing scores with
  `story/rank.mjs store`. Use `rank --all` to check the title and band headers
  as well as the other slides; missing or stale scores do not pass.
- `node --check` each edited JS file; `node <skill-dir>/refresh/evidence.mjs` exits 0.
- Structure check in preview (fail and fix, do not report):
  - `CracktroDeck.deck().slides[0].group` is used by no other slide, and its row has no band header.
  - The next band is the product band: a header and 3 to 5 slides on what the product is and its headline
    features, with no workflow names.
  - One header-less inspiration interlude sits before the first workflow band.
  - At least one flow explainer steps through activation → agent → detection → safe outputs → human gate;
    each band with a distinct mechanism has its own.
  - A table of slide → band → archetype (from `--inventory`) shows no archetype twice in a band and no two
    adjacent slides alike; captures of a band's slides side by side do not look like the same template.
  - Every band with a header has 3 to 7 main-line slides that answer its `deck.json` question in the shape
    for its size; `story/check.mjs` prints no band-size warning.
  - `document.querySelector('link[rel~="icon"]')` resolves to the deck's `favicon.svg`, which loads, is
    not the starter's glyph (unless that is the product's identity) and uses the skin's `base` and hero
    hue (§5 Favicon).
- Re-run each refresh query once and compare with the slide's numbers.
- Preview loop (`SKILL.md`): open every slide, step to its last step, capture `.stage`; on each
  evidence-backed slide, click each evidence node (or button) and verify its highlighted excerpt and source link. Check
  the skin cycle (T) and sound toggle; no console warnings from `create` (tours, ids, deprecated slide `evidence`).
- Run `node <skill-dir>/verify/arrows.mjs <deck>` and require exit 0; fix each skewed or detached
  arrowhead per [arrows](arrows.md), then check the arrows on the rendered slide.
- With browser prerequisites, run `node <skill-dir>/verify/overflow.mjs <deck-url>` across all initial
  and consumed steps; require exit 0. Fix overflow, obvious text overlap or text bleeding out of its card (exit 1), investigate tool/runtime failures (exit 2),
  and report missing prerequisites as not run. Opt out only intentional decoration, never text.
  See [setup](setup.md#optional-overflow-verification) for JSON/tolerance options and limitations;
  this does not replace the preview loop.
- Tests (the layout's optional `tests` path and documented runner) and the
  performance guard (`perf.md`) when available; otherwise report them as not
  run. Do not assume a `docs/` application or gh-aw's browser spec.
- Update instructions installed per construction gate 5.
- PR per `SKILL.md` Pull requests: inline captures of the title, inventory, one slide per band and the
  finale; list the context brief, cluster table, deck arc and story inventory in the description; name every
  strip derived from synthetic data.

## Deck about another repository

For a deck about a repository you do not own (a showcase, not an install):

- Set `REPO=<owner>/<name>` for every helper; never write to that repository (no issues, PRs or comments).
- Build in a project-local workspace: `node <skill-dir>/scaffold.mjs --dir <workspace>/site/cracktro --minimal`, with a workspace
  `.github/cracktro.md` beside it (run it from inside `<workspace>`, or keep the workspace in the temp folder: the scaffold
  refuses a `--dir` outside the current repository root and the temp folder), and validate the slide list with `loadSlides(<path>)` from `build/slides.js`.
- Pick the layout `engines` from its workflows: `workflow` (default) shows each workflow's real engine.
- Voice, tests and publishing need the owner's layout: report them as not run.

## gh-aw reference deck

The gh-aw deck's editorial policy, allowlists and per-slide data exceptions
live with that deck in
[github/gh-aw `docs/src/cracktro/content-rules.md`](https://github.com/github/gh-aw/blob/main/docs/src/cracktro/content-rules.md),
and its refresh recipes in
[`docs/src/cracktro/refresh`](https://github.com/github/gh-aw/tree/main/docs/src/cracktro/refresh).
They are not defaults or requirements for a new deck; never copy their
historical figures into another deck as current evidence.
