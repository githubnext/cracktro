---
name: cracktro
description: Create, update, preview, and verify an interactive cracktro talk deck (slides, SVG diagrams, transitions, WebAudio sound, skins, voice track, speaker notes); export static PDFs or LinkedIn carousels; on first deck use, discover the repository's docs layout and generate a default deck of its agentic workflows, or of its GitHub Actions CI/CD when it has none. Mine GitHub issues and pull requests for workflow metrics such as time to merge, or Central Agentic Ops (CAO) for campaign and workflow behavior.
license: MIT
---

# Cracktro talk deck

For analysis-only requests about [CAO](cao-mining.md) or [GitHub issues and PRs](github-usage-mining.md),
use the linked mining guide and return findings without setting up or changing a deck.

For an Azure Data Explorer (ADX/Kusto) dashboard URL or export, or any Kusto evidence, read
[adx-dashboard.md](adx-dashboard.md) before choosing a story: it resolves tiles to KQL, runs
read-only queries through the Kusto MCP and keeps snapshots reproducible and publish-safe.
ADX data is private: refuse ADX work in a public repository ([§1](adx-dashboard.md#1-tools-and-access)).

For Microsoft 365 evidence via the Work IQ MCP, read [workiq.md](workiq.md) and
run its repository check **before any Work IQ call**. Refuse
workplace-data research unless the consuming checkout is confirmed private or
internal. Treat Work IQ as HBI: never write PII, private or sensitive data, or
raw results to files, even temporarily. Decks may store only cleared,
non-sensitive aggregates. Analysis-only requests skip deck setup and authoring.

Whenever you create or modify a simulation, **read [simulator.md](simulator.md)
before choosing or writing a model**. Search its [model catalog](simulator-catalog.md#model-catalog)
by the lesson or lever, reuse a matching worker and follow its scaffold and
`CracktroSim.attach` instructions. For branches and retries, interacting agents,
stock-and-flow feedback or uncertainty estimates, start with the four runnable
[engineering lab scenarios](simulator-engineering.md#engineering-lab). For sampling bias,
A/B tests, Bayesian updates, prediction or interventions, search the generated
[statistical worker catalog](sim/catalog.md) for compatible inputs, outputs,
limits and runnable configurations. Scaffold just the workers you need
(`--with population,inference`, for example) or use `--with statistics`
for all six. Only load `sim.js` after `runtime.js`, never the worker files. Follow the
[statistics lab and composition guide](simulator-statistics.md#statistics-lab) to connect workers.

Use Claude Opus 5.5 (`claude-opus-5.5`) for deck work, including subagents. When a
user or host explicitly configures tiered model routing to reduce cost, keep Opus-class
high reasoning on Story architect, Theme designer, Slide producer, Editor and Rank
reviewer; mechanical read-only scouts, `--sync-scripts` updates and deterministic
`verify/ci.mjs` runs may use a fast/standard tier.

Already assigned one slide by a coordinator? After the brief's version check, use
`remake-card.md` as your only skill preload and the supplied layout and audience.
Rank reviewers need only `story-rank.md` §Rubric and §Flags plus judging inputs.
Neither role should restart this guide or load the coordinator's references.

Coordinating a deck? Use this kickoff yourself or include it inline when launching a coordinator:

> Read §Deck layout and §Audience, then `coordinator-card.md` before any phase guide.
> Load only the current gate's sections, never the producer card or whole playbooks.
> Keep logs and images on disk. Reuse each band reviewer for confirmation on the same
> revision; collect text only. Re-extract and use fresh reviewers after merging changes.

Creating a deck, remaking slides or a multi-slide update runs as a coordinator
with child sessions: discovery, research, story, skin, each slide and each
review run in their own child session that preloads only its role's files
(`child-sessions.md`). Run up to four independent slide producers in parallel,
each with its own preview port (`--port 0`); merge serially. That guide also defines portable checkpoint/restart
handoffs and the read-only `story/handoff.mjs` reconciler. The coordinator
plans, gates, merges and reports; it never produces slides inline when children
or fresh subagents are available.

Delegate research, graph/layout precomputation and verification early, before
large outputs fill the coordinator's context; do not wait for compaction to
split the work. Use the self-contained inline role briefs and fallback rules in `child-sessions.md`:
isolated children install the same reviewed release locally and receive their own inputs, never paths
into the coordinator worktree. Shared-checkout subagents use disjoint outputs and serialized Git writes.

A dependency-free browser deck of horizontal bands, published at the layout's
`url`. The skill implementation is separate from the consuming repository's
talk content.

## Deck layout (mandatory, first)

- Read `.github/cracktro.md` at the repository root: front matter `deck` (deck
  folder), `slides` (slide list), `serve` (static preview root), `url` (published
  deck), `audience` (readers, familiarity, goal, tone and depth), then the
  Audience section, docs system, deployment, preview, integrations and publishing.
- Missing: follow `setup.md` to discover and confirm a layout before creating a
  deck. Never guess a docs framework, static folder, deployment base or tests.
- During setup, prefer GitHub Pages for this static site. Scan existing Pages
  publishers and extend their upload job with a read-only preparation job;
  only when none exists, add a default-branch, path-filtered publishing workflow.
  Follow `setup-publish.md` Pages publishing, including branch-based publishers.
- Throughout this guide, `<skill-dir>` means the active installed skill
  directory; `<deck>`, `<slides>` and `<serve>` mean the layout values.
  `<tests>` means its optional host browser-spec path, not a bundled test.
  Run commands from the consuming repository root unless stated otherwise.
- Skip unavailable integrations and report them as not run. Generic hosts do
  not inherit gh-aw's voice requirements, asset/URL allowlists or test suite.
- Before the first commit, even in a single session, check `git config user.name`
  and `git config user.email`. Preserve a configured identity. If either is
  missing, use the user's confirmed identity; `gh api user` can supply their name
  (or login) and `<id>+<login>@users.noreply.github.com` address only when the
  authenticated account is the intended author. Otherwise ask the user.
  Use repository-local config or per-commit `git -c user.name=... -c user.email=...`;
  never borrow another author's identity from Git history.

## Audience (authoring context)

Use the layout's `audience` summary and `## Audience` section throughout research,
structure, slide design, evidence selection, captions, speaker notes and review.
If audience context is missing or incomplete, mine it from the consuming repository
and backfill the layout before planning or authoring slides. Follow `setup-layout.md`
"Mine the audience"; do not wait for the user to supply it. Explicit user direction
overrides mined assumptions; keep the layout current when the intended readers change.

- Structure the deck around the readers' goal or decision. Introduce prerequisites
  before using them; progress from familiar ideas to the required complexity.
- Match tone, terminology, examples, metaphors, code depth, chart literacy, text
  density and reveal pacing to their recorded familiarity, not the agent's expertise.
  For mixed readers, serve the primary group in the main line and put specialist
  detail in optional exploration.
- Choose evidence that answers their questions; explain units, baselines, mechanisms
  and relevance at their level. Simplify the explanation, never the truth: retain
  sources, uncertainty, limitations and the distinction between measured and synthetic.
- Include the audience and its assumptions in every child brief. Review whether
  these readers can understand the takeaway and its evidence without hidden context.
  The audience describes the deck's readers, not necessarily the product's users.

## Construction gates

Before calling a deck complete, run these gates in order:

1. For a public repository, include at least one measured data story with a committed
   `refresh/<slug>.md` plan; keep source excerpts distinct from measured figures.
   When authoring a data slide, decide whether presentation-time freshness helps
   the audience. Opt into the [`Slide.liveData` API](data-refresh-live.md#optional-live-data-on-the-presentation-stage)
   for supplemental metrics that can change without invalidating the story.
   Render a complete bundled snapshot first and add validated live data alongside
   it when available. Register a bounded, reviewed server-side query.
   Keep evidence for fixed claims and narration pinned to a reviewed snapshot.
2. Run `story/rank.mjs` on every non-frozen slide, including the title and band
   headers. Store every score at **80/100 or higher** in `<slides>`; lower scores
   must be revised and ranked again.
3. Run `story/check.mjs` and the evidence check. The story check enforces the
   Rank threshold by default; `--no-rank` is an explicit, reported opt-out, not a
   passing Rank gate. Use `story/rank.mjs signals` to verify stored-rank freshness.
4. Confirm `index.html` links a themed `favicon.svg` mined from the repository's
   icons, logo and skin, not the starter glyph (`default-deck-theme.md` §Favicon).
5. Report the minimum, median and any sub-80 slide ids, plus the measured-data
   source and snapshot. Never describe a zero-item evidence check as a pass when
   evidence references were not parsed.

The `verify/ci.mjs` gate covers source/build/lint/voice checks and optional smoke/overflow.
It does not cover Story Rank, `story/check.mjs`, or the themed-favicon construction gate.

## Repository context

- Resolve the consuming repository rather than hard-coding its owner, slug,
  Pages URL or deployment base. Shell: `. <skill-dir>/refresh/repo.sh`; Node:
  import `repo` from `<skill-dir>/refresh/repo.mjs` and call `repo()`.
  Resolution uses `$REPO`, `$GH_REPO`, `$GITHUB_REPOSITORY`, `gh repo view`, then
  the `origin` remote. Use `-R "$REPO"`, `repos/$REPO/...`, `repo:$REPO`.
- Installed skill paths vary by agent. The examples below use
  `.agents/skills/cracktro`; do not assume `.github/skills/cracktro` exists.
  If it is missing, rerun the pinned command in the layout's Skill section or
  use the same tag with the [release tarball](setup-install.md#fast-install-from-a-release-tarball).
  If SAML blocks `gh`, use the [anonymous `curl` fallback](setup-install.md#when-saml-blocks-github-cli).
- Published URLs come from layout `url` and the host's deployment settings.
  A reference-deck example is not evidence for the current host's layout.

## Version and source

- [githubnext/cracktro](https://github.com/githubnext/cracktro) is the
  canonical source; [its releases](https://github.com/githubnext/cracktro/releases)
  are the only versions. Copies elsewhere (vendored or mirrored skill trees)
  may lag: reinstall from upstream rather than trusting their age.
- An installed skill's version is the `metadata.github-ref` release tag that
  the install records in this file's front matter, with `metadata.github-repo`
  naming githubnext/cracktro.
  `node <skill-dir>/scaffold.mjs --version` prints it, or `unversioned` for a
  source checkout, a copy without that metadata, a branch, a SHA or another
  repository. Never infer a version from HEAD or the latest release.
- The scaffold stamps that tag into the deck's `runtime.js`; the runtime-only
  release bundle stamps its own tag. Pages read it as `CracktroDeck.release`
  (`{ repo, tag }`, `null` when unversioned); the slide map (G) shows it beside
  its heading as `cracktro <tag>`, linked to the release, or
  `cracktro unversioned`; `grep cracktro-release <deck>/runtime.js` shows it
  without a browser.

## Agent navigation and maintenance

- Find slides in `<slides>` by Id and read their Summary before opening the
  slide's `<deck>/deck/<id>.js` file. Link as `#<id>`, never `#N`.
- `#### Frozen` locks a slide against automatic ranking/remakes/reordering;
  only an explicit request naming that slide unlocks work on it.
- `#### Rank` is agent-only cached story scoring with a fingerprint.
  Only `story/rank.mjs store` writes it; changed content makes it stale.
  See `story-rank.md`.
- `#### Evidence` is agent-only slide staleness: the files a slide's facts
  rest on and the commit they were last verified at. It is independent of
  Rank. `staleness/staleness.mjs score` ranks slides from 0 (fresh) to 1
  (stale); after confirming a slide's claims against changed evidence, record
  the baseline with `staleness.mjs verify --ids <id>`. See `staleness.md`.
- Every new slide must earn a story rank of at least **80/100** before it
  ships. Review the rendered slide using [the story rank procedure](story-rank-procedure.md#procedure),
  revise and re-rank anything below 80, and store the passing score with
  `story/rank.mjs store`. A missing or stale score does not pass.
- Add, remove, move, rename or reword a slide: update its `<slides>` section
  (Heading, Summary, Keywords, Captions and any Visualization) in the same
  change. Summaries are durable public takeaways, not aging counts or dates.
  Band headers start `Band header (<band>):`; keywords are accurate,
  comma-separated search terms.
- Never start a content slide's heading with its band's display title. In
  **Security**, write **Tokens expire after one hour**, not **Security: Tokens
  expire after one hour**. Check again after moving slides or renaming a band.
- Captions are the spoken voice script: write them as a Host/Builder
  conversation per `tts/personas.md` and `voice.md` "Write the voice script
  first", never as a reading of the heading, summary, notes or on-slide text.
- When the host has recorded voice, caption or slide changes require its voice
  update too (`voice.md`). Remove/rename matching clips with their slides;
  run the voice check and report a blocked build explicitly. Check free disk
  space first (`voice.md` "Disk space"); when it is short, or a voice script
  exits 2 with `voice skipped`, skip voice and tell the author why. If the
  sandbox cannot access the GPU, give the author the exact command to run in
  their own terminal ([GPU fallback](voice.md#gpu-unavailable-in-the-sandbox)).
  No voice integration means no mandatory voice generation.
- When build metadata is wired, `<slides>` generates JSON-LD `hasPart`, the
  `AGENT GUIDE` slide index and `captions.js`; do not maintain a second list
  in `index.html`. Invalid metadata must fail the integrated build.
- Speaker notes follow `speaker-notes.md`: concise What/Why/When cues at the
  layout audience's level, with evidence caveats.
- For a PDF or LinkedIn carousel, follow `pdf.md` for authoring, export,
  accessibility limitations and verification.
- Before public content, read `content-rules.md` and the host's policy.
  Verify through the preview loop and available tests.

## Files and ownership

- `<deck>/index.html`: classic deferred scripts, the HTML/CSS
  `#cracktro-loader`, canonical/Open Graph/Twitter meta and `AGENT GUIDE`
  markers. Source HTML stays hand-written; build metadata changes the served
  or emitted copy. Use deck-relative asset URLs.
- `<deck>/captions.js`: generated captions and low-vision reading metadata from
  the canonical slide list, seeded by the scaffold only when missing.
  A build integration refreshes it after edits; rerunning the scaffold does
  not overwrite it.
- `<deck>/runtime.js` and `runtime.d.ts`: copies of canonical
  `<skill-dir>/engine/` files. Keep runtime defects in the reusable engine,
  then refresh the copy with the scaffold; never hide a fix only in a talk.
- `<deck>/deck/<id>.js`: one slide per file (enforced by lint rule
  `deck/one-file-per-slide`), registered with
  `CracktroDeck.slide({ id, scope: true, css, build })` and loaded by a
  `<script defer src="./deck/<id>.js">` tag in `index.html` before `deck.js`,
  in slide-list order (`mechanics-slides.md` "Slide files"). The scaffold seeds
  per-slide files by default, warns when a file is not loaded or a tag names a
  missing file, and `--sync-scripts` rewrites `<script>` tags in `<slides>`
  order. Run `node <skill-dir>/split-deck.mjs` (or `build/cli.mjs --split`) to
  break a legacy monolithic `deck.js` or multi-slide module into `deck/<id>.js`.
- `<deck>/deck.js`: shared deck CSS, the `kit` of helpers the slide files
  use, band themes, tours, skins and sound (never inline slide definitions).
- `<slides>`: the canonical ordered slide metadata, including generated band
  headers; optional public Learning metadata for interactive tutorials
  (`slides.md`), and agent-only Frozen, Visualization, Evidence and Rank fields.
  Use `node <skill-dir>/edit/cli.mjs --list` and `--moves <file|->` to inspect
  and batch slide reorders or column/band moves; add `--dry-run` to preview
  the layout without editing sources. See [slide editing](slides.md#editing).
  For learning journeys, use competency relationships rather than fixed branches;
  implement and report activity outcomes explicitly, without equating a visit with
  completion or demonstrated competence.
- `<deck>/fonts/`, `assets/avatars/`, `pdf.js`: shipped engine assets and
  licences. `uas*.js` and `assets/uas/` power the UAS explorer
  (`uas-explorer.md`) and load only on a slide that uses it. `graph.js` with the vendored `msagl.js` layout engine draws
  graphs, including massive ones (`graph.md`), and loads only on a slide that uses it. `kinetic.js` animates code stories
  (`kinetic.md`) and loads only where a deck or slide opts in. `treemap.js` explores weighted trees and forests
  with canvas, drill-down, search and full-screen navigation (`treemap.md`), loaded only by an exploring slide. `repotown.js`
  adapts the pinned Repotown release to deck lifecycle and the shared room (`repotown.md`); game sources and tooling live in githubnext/repotown. `room.js` shows the
  live audience room's presence pill, join dialog and operator toolbar (`room.md`) and stays idle unless `serve.mjs --room` opened the deck. `quiz.js` (needs `room.js`) adds live quiz, vote and leaderboard slides with their own soundtrack; they run standalone without a room. Host-owned diagrams, social cards, voice clips or extensions
  follow its own content policy, not gh-aw's asset whitelist.
- `<skill-dir>/build/`: layout/parser helpers, framework-neutral metadata
  API/CLI, Vite plugin and Astro adapter; see `setup-build.md` Build integration.
- `<skill-dir>/tts/`, `perf/`, `refresh/`, `story/`, `starter/`: voice tooling,
  performance guard, data/evidence helpers, story validation and starter
  sources. These are implementation files, not a second host deck.

## Reference files (load only what the task needs)

| File | Load when |
|---|---|
| `setup.md` | Discovering or changing layout, docs hosting, preview or deployment. |
| `coordinator-card.md` | Start here for deck coordination: dispatch, text-only review, integration and compact reports. |
| `child-sessions.md` | Creating a deck, remaking slides or a multi-slide update: coordinator rules, checkpoint/restart, child roles, preload lists and brief template. |
| `remake-card.md` | Slide producer: one assigned slide, from evidence and design through verification and handoff. |
| `update.md` | Updating or upgrading an existing deck end to end: release-notes differential, usage scan, product changes, opportunities, new runtime, checks, migrations, data refresh and Story Rank. Default decks install it as `.github/instructions/cracktro-update.instructions.md`. |
| `default-deck.md` | Researching and producing a repository's default talk: its agentic workflows, or its GitHub Actions CI/CD when it has none. |
| `github-actions.md` | Understanding and explaining GitHub Actions CI/CD: Actions-only decks, pipeline, release or deploy slides. |
| `storytelling.md` | Workflow-slide intent, evidence, narrative, concepts and review; routes to `story-*.md`. |
| `mechanics.md` | Bands, stable header ids, steps, navigation, transitions, CSS, sound or workflow diagrams; routes to `mechanics-*.md`. |
| `shaders.md` | Author WebGL fragment layers with accessible HTML/SVG fallbacks, slide lifecycle hooks, and verification. |
| `content-rules.md` | Public copy, data, people, images or links; links to the separate gh-aw-only historical appendix. |
| `workflow-prompts.md` | Optional `/agentic-workflows` prompt lines and phone dialogs. |
| `data-refresh.md` | Reproducible measurements and per-slide refresh plans. |
| `lsp.md` | Code analysis that needs structure, not text: definitions, references, implementations, call hierarchies, or a repository's call/dependency graph for `graph.md`. Pinned TypeScript, Python and Go language servers, the read-only `lsp/lsp.mjs` CLI (distilled from gh-aw `tools.lsp`), graph extraction, validity limits, safety, eval. |
| `repo-analysis.md` | Analyzing a repository beyond its workflows: framing questions, qualifying the repo, team shape, code hotspots, supply chain, adoption, bots and agents, validity threats. Sources in `references.md` §Repository analysis. |
| `qmd.md` | Searching a large codebase by meaning: installing qmd, indexing with globs, keyword, vector and hybrid queries. Complements `lsp.md`. |
| `codegraph.md` | An off-the-shelf code graph without language servers: pinned CodeGraph install, indexing, callers/callees/impact/affected-tests/cycles queries, and `graph/codegraph-export.mjs` for `graph.md`. Fast and multi-language; verify key edges with `lsp.md`. |
| `github-usage-mining.md` | Mining GitHub issue and PR usage patterns (time to merge, review wait, backlog). Analysis-only reports skip deck layout and authoring; slide evidence also follows the deck workflow. |
| `cao-mining.md` | Mining Central Agentic Ops (CAO) campaign reliability, workflow failures, tool use and AI Credits via `gh cao` or read-only MCP. Analysis-only reports skip deck layout and authoring; slide evidence also follows the deck workflow. |
| `ado-pipelines.md` | Inventorying or mining Azure DevOps agentic pipelines compiled by ado-aw (`# @ado-aw` lock files). |
| `adx-dashboard.md` | Azure Data Explorer dashboards and Kusto evidence: reading `dashboard.json` (pages, tiles, queries, base queries, parameters, sources) with `adx/dashboard.mjs`, read-only bounded KQL via the Kusto MCP, derived queries, rule changes, snapshots and publish-safe provenance. |
| `workiq.md` | Microsoft 365 HBI evidence: private/internal checkout guard, aggregate-only Work IQ reads, no PII in files, and reviewed snapshots. |
| `refresh/evidence.md` | Creating, checking, mining or re-pinning Show evidence excerpts. |
| `brand.md`, `theme.md` | Colour, contrast, skins, typography, glows and gradients. |
| `concept-style.md`, `guide-style.md` | Header-less concept interludes or guide-slide examples. |
| `brand-grid.md` | Optional product/customer logo grids and their brand constraints. |
| `slide-patterns.md` | Archetypes, step engines and the demo-style title slide; examples come from the [gh-aw deck](https://github.github.com/gh-aw/cracktro/). |
| `arrows.md` | Drawing or reviewing SVG arrows, wires and jump arcs; the `verify/arrows.mjs` broken-arrow linter. |
| `data-stories.md`, `visual-language.md` | Honest encoding, accessibility, visualization preference and the Visualization field. |
| `trace-exploration.md` | Designing recorded execution traces, reversible-debugging views, and fair comparisons between observed and what-if runs. |
| [Temporal charts](temporal-charts/research.md) | Choosing playback, a persistent history, or both for a time series, moving map, or changing network. Includes an offline demo and study references. |
| [Git history visualization](git-history-visualization.md) | Extracting a module-by-milestone heatmap from Git and drilling into a real code diff, with a reproducible build recipe and research references. |
| `story-rank.md` | Cached scoring and focused slide/band improvement passes. |
| `staleness.md` | Slide staleness: Evidence manifests, drift and decay scoring, the staleness CLI and the freshness workflow. |
| [GitHub slide assets](asset-generator.md#github-skin-slide-playbook) | Branded artwork for `github` skin slides: check the optional `asset-generator` MCP first. Also covers setup and companion media. |
| `voice.md` | Recorded voice integration and caption synchronization when available. |
| `a11y.md` | Accessibility reviews and changes to content, controls, themes, media or motion; bundled axe scan, light/dark slide contrast lint and manual WCAG checks. |
| `diagnose.md` | Finding, explaining and fixing rendering or step-accessibility defects at any step or animation sub-step; the `verify/diagnose.mjs` CLI. |
| [simulation/SKILL.md](simulation/SKILL.md) | Designing a simulation slide: one causal mental model, ideation patterns, rules, self-review, research references. |
| `learning/SKILL.md` | Designing research-grounded learning experiences: competency goals, activity recipes, adaptation, evidence and evaluation. Read only for instructional or workshop-authoring tasks. |
| `lean.md` | Formalizing and proving the math in simulators, evidence panels, tooltips, data slides and story ledgers with Lean 4, then reviewing intent, Lean and code for consistency. |
| `kinetic.md` | Animated code explanations: declarative scenes of code, text, trace and diagram panels with line reveals, typing, focus, morphing, layouts, connectors, transfers and six choreography presets (code-to-execution and others); timing ranges and anti-patterns. Research in `kinetic/research.md`. |
| [simulator.md](simulator.md) | Required for simulation changes: searchable models and demos, runnable examples, worker contract, clocks, controls and slide lifecycle. |
| `uas-explorer.md` | Story-driven explorers over recorded agent sessions (UAS): acquiring and sanitizing recordings, story steps, views, timeline tracks, new modules. |
| [MSAGL reference](msagl/SKILL.md) | Lower-level MSAGL behavior for Cracktro graphs; deck work must use the Cracktro scaffold, `graph.md` and `diagram-layout.md`, not install `@msagl/core` directly. |
| [Reflection playbook](reflection/SKILL.md) | Reviewing a completed Cracktro session and its child work in a fresh session, then filing an anonymized, actionable issue. |
| `graph.md` | Any slide about connections (dependency networks, call graphs, service, org or ownership maps) beyond about 40 nodes, or graphs the audience explores; built for thousands of nodes: vendored MSAGL layout in a dedicated worker, the skinnable SVG/WebGL viewer, precomputed layouts (`graph/layout.mjs`, packed `.cgl`; precompute so graphs appear instantly), story steps, graph tours with routed fly-throughs (`graph/tour.mjs`), upgrading MSAGL. |
| `room.md` | Live audience participation from phones: `serve.mjs --room`, the join dialog (QR code and 6-character code) opened from the presence pill, automatic per-slide dot voting outside quizzes, slide sync to phones, live quizzes, unscored votes and the leaderboard (`CracktroQuiz`: answer identities, timers, soundtrack), the operator toolbar, the activity contract for new synchronized activities, `window.CracktroRoom`, the security model and tunnels/TLS. |
| `repotown.md` | Tell a software development story with RepoTown cutscenes and broadcast messages, or render a playable GitHub simulation. Use the pinned adapter in standalone decks or the local game in githubnext/repotown's own deck. Covers shared rooms, release upgrades and City migration. |
| `treemap.md` | Exploring hierarchical containment and relative size in large trees or forests: weighted canvas treemaps, drill-down, breadcrumbs, history, search, pan/zoom, full-screen lifecycle, inherited Cracktro theme tokens, Octicons and reduced-motion-aware movement. |
| `diagram-layout.md` | Static diagrams and connectors between already-positioned SVG artwork. Use `graph/diagram.mjs` at design time: for existing artwork, turn its bounds and any obstacles into fixed nodes, preview and refine the bundled paths, then bake the routes into plain slide SVG. No viewer or worker at runtime. |
| `perf.md` | Runtime rendering, animations, timers or tick work; browser prerequisites and budgets. |
| `pdf.md` | Creating and checking PDF exports or LinkedIn document carousels. |
| `readme-gallery.md` | Slide PR screenshots by default. README gallery only on request. |

## People, content and colour

Default `people: mascots` draws Mona and Ducky, not real identities. The runtime
reads `<meta name="cracktro-people">`, which the scaffold mirrors from the
layout. Other hosts may explicitly choose `people: github` with consent.
Use role icons for serious topics; never generate or redraw GitHub mascots.
See `content-rules.md` for reusable policy and separately scoped gh-aw rules.

Default `engines: workflow` preserves each workflow's declared engine;
`engines: random` is a seeded diversity mode for talks about engines, not an
accurate claim about a workflow's configuration.

Keep a neutral canvas/text with one accent hue per slide (`brand.md`).
The tutorial and light starters default to the GitHub skin, which supports both
colour schemes. When targeting `github`, check for the optional `asset-generator`
MCP and suggest it for [branded openers and product shots](asset-generator.md#github-skin-slide-playbook)
if enabled and the host allows images.

Without a skin that forces a scheme, `scheme: "auto"` follows the
viewer's `prefers-color-scheme` (or the slide map's switch), deriving light mode
from the dark deck. `"light"` forces light mode (use the light palette throughout) and
`"dark"` stays dark for every viewer; use either only when the author asks for it. Every colour is then configured for both modes or
adjusted automatically; a skin with `scheme: "light"` forces light (`theme.md`
Light decks and colour schemes).
Use resolved typography variables (`theme.md`), not hard-coded font families.
Never make text wavy: no sine scrollers or per-letter bobbing (`brand.md`).
Open with a demo-style title slide designed for the talk (`slide-patterns.md`
"Title slide: a demo opening"). The GitHub skin includes opt-in
[Mona title and concept templates](theme-skins.md#github-slide-templates).
Never distinguish opposing states by red/green alone: prefer blue/orange with
a label, icon, dash or other non-colour cue.

## Preview loop

A direct static preview needs no build, but does not apply metadata injection:

```bash
node <skill-dir>/serve.mjs --port 0
# Open the URL printed by this process, then navigate to #<id>.
```

Run from the consuming checkout. The dependency-free server reads layout `serve`
and `deck`, binds only to loopback, and sends `Cache-Control: no-store` on every
response so reloads pick up edits. `--port 0` asks the OS for an available port,
avoiding clashes between concurrent previews. Always open the exact URL printed
by this server process; it includes the assigned port, so you don't accidentally
inspect another agent's preview.
Without a layout, `--dir DIR` serves the deck's parent folder. When the deck loads
files above it (e.g. `../../engine/`), add `--serve ROOT` with a root that
contains both, instead of switching to another static server:
`node <skill-dir>/serve.mjs --dir <skill-dir>/kinetic/examples --serve <skill-dir> --port 0`.
After replacing a caching server, hard-reload once (and remove any service worker).
Keep the server running using the host's supported process mechanism. Also
check the host's integrated dev/build preview, including its deployment base.
After each edit:

1. `node --check <deck>/deck.js`, each edited `<deck>/deck/<id>.js` and each
   other edited JavaScript file.
2. Reload; check the browser console and network failures.
3. Jump by stable hash or an accessible slide control. Right/Space runs
   in-slide steps; Cmd/Alt+Right changes slides without stepping.
4. Await `CracktroDeck.deck().whenSettled({ timeout: 10000 })` after navigation
   or `deck.step(1)`. It waits for finite transitions, assets and finite
   `slide.remaining()` holds, not infinite loops or clocks.
   `deck.state()` reports the settled slide/step.
   Ordinary pushes take 800 ms, with additional light/dark or security
   staging; see `mechanics-lifecycle.md`, not a fixed sleep.
5. Prefer structured diagnostics over screenshots for defects:
   `node <skill-dir>/verify/diagnose.mjs <url> scan <id> --errors`, then
   `explain` the reported element at its `firstSeen` address, fix the
   `source` it names, and re-run `scan`/`describe` (`diagnose.md`). It covers
   every step and animation sub-step, with causes and source lines.
6. Capture the `.stage` element (fixed 1920×1080, scaled to the viewport) for a
   16:9 slide image. Capture chrome separately when checking controls.
   Wait for two matching captures when necessary, and verify the hash has not
   advanced after the final step.

Arriving from a later slide calls `enter(-1)`; many slides use that to show
their last step. `deck.go(index, { restart: true })` explicitly restarts at
forward `enter(1)`, even on the current or a preceding slide. Browser-injected helpers and
error collectors disappear on reload; reinstall them. Do not overlap browser
evaluation calls or run long blocking loops.

For a narrow preview pane, `create({ forceDesktop: true })` or
`?viewport=1920x1080` opts into virtual desktop CSS media dimensions without
changing the design canvas. For single-slide authoring, run
`node <skill-dir>/verify/slide.mjs <id> --out <dir> --diagnose --signals --json`
to run static lint, stepped smoke, light/dark overflow, diagnostics, light/dark
captures and full-motion story signals in a single browser launch. See
`mechanics-automation.md` for limits, `verify/shoot.mjs` for standalone captures, and
`verify/walk.mjs` (`verify/smoke.md`) for interactive step walks.

## Tests and pull requests

Use the layout's integrations and optional `<tests>` path, plus
`node <skill-dir>/verify/ci.mjs --serve --tests` for deterministic source,
metadata, static deck/CSS/test lint, voice sync, smoke and overflow gating
without duplicating Cracktro engine unit tests in the host repository. Run the host's
documented runner against `<tests>` and its integrated build when present; no universal
`docs/` working directory, package install or Playwright config is assumed.
Missing dependencies, layout, browser or voice assets are blocked checks, not
passes. The separate performance guard needs Node and Chrome (`perf.md`).

Slide PRs (create or update): if GitHub user attachment uploads are unavailable,
skip screenshots. Otherwise embed [screenshots](readme-gallery.md#pr-screenshots)
in the **PR description**. New slide: one image. Updated: **before and after**
side by side. Never commit screenshots. Follow the host's publishing instructions.

## Slide object and runtime reference

The authoritative API is `<skill-dir>/engine/runtime.d.ts`. Typical slide:

```js
slides.push({
  id: "review-loop",
  group: "process",
  key: "review",          // optional column head
  // under: "review",    // alternatively, a same-group example of that head
  notes: "What: ...\nWhy: ...\nWhen: ...",
  el: h("section", { class: "slide demo-review" }, /* content */),
  enter(dir) {},          // 1 forward, -1 back; reset local state here
  tick(t) {},             // current-slide clock, paused while parked
  onNext() {},            // true only when an in-slide step was consumed
  onPrev() {},
  steps() { return [done, total]; }, // required when onNext is supplied
  stepNav: true,          // optional: dock step buttons, for content that keeps ←/→ when focused
  still() {},             // optional finished frame for export
});
```

Use `CracktroDeck.now()` or `tick(t)`, not wall time, for timed slide state.
`h`, `letters`, `font`, `aw`, `synth` and `create` are runtime helpers; see
`mechanics-styling.md`, `mechanics-diagrams.md` and `mechanics-steps.md` for CSS namespaces, icons and diagram/step contracts.
`experimental` is an optional badge string; any feature-registry validation
belongs to the host, not to a universal gh-aw registry.

## Runtime bug scribe and end-of-run reflection

For a suspected reusable-runtime defect, keep one sanitized bug record per
run; if coordinated child chats are available, a single read-only scribe may
maintain it. No scribe is needed for ordinary deck edits or feature work.
Record suspected/confirmed/disproved status, synthetic repro, observation vs
hypothesis, local fix and verification; never relay consumer content or raw
logs. If messaging is unavailable, keep the same record in the parent and
state that limitation at handoff.

Before changing the runtime, record installed upstream provenance from active
skill metadata (`metadata.github-repo`, `metadata.github-ref`,
`metadata.github-tree-sha`; see [Version and source](#version-and-source)) or
the matching installed-skill entry. A tree SHA
is not a commit SHA; absent or non-upstream provenance is unknown, never the
consumer's HEAD or the latest upstream release. Compare vendored and canonical
engine files where possible and record divergence.

At handoff, review whether a runtime bug was actually fixed. If none, do not
invent an issue suggestion. Otherwise review the diff and verification, obtain
and check the scribe's final draft if available, and suggest a copy-ready
issue-as-intent for [githubnext/cracktro](https://github.com/githubnext/cracktro/issues):
problem, desired outcome, minimal synthetic repro, expected/actual behavior,
public upstream area, provenance or unknown, implementation-independent
acceptance criteria including regression coverage, verification and uncertainty.
A local fix is evidence, not a prescribed implementation or proof of an
upstream repro. Remove all consumer/user content, identifiers, paths, URLs,
screenshots and code; never invent missing evidence or create an issue without
an explicit request.

For a broader review of a completed deck session and its child sessions,
start a fresh session and follow [`reflection/SKILL.md`](reflection/SKILL.md).
It reviews the skill and tooling, not the deck's story or design, and files at
most one anonymized issue. Do not run that playbook inside the session being
reviewed.
