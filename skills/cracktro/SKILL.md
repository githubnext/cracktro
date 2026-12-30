---
name: cracktro
description: Create, update, preview, verify, playtest or optimize interactive Cracktro decks. For KQL or SQL analysis, record the measurement contract before opening candidate queries. Turn papers into research talks (Paper2Cracktro), export PDFs or LinkedIn carousels, mine GitHub and Central Agentic Ops (CAO) metrics, or review contributor activity across repositories. For a first deck, discover the docs layout and present agentic workflows or, if absent, GitHub Actions CI/CD.
license: MIT
metadata:
    keywords: Cracktro, talk deck, workspaces, authoring, creative direction, GitHub Pages, spatial layout, verification, Story Rank, final handoff
---

# Cracktro talk deck

**Analytical queries, including reviews:** keep candidate queries, dashboards
and results out of the first read batch. [Record the contract first](adx/query-intent.md#first-read).
After composition: [blind reconstruction](adx/intent-validation.md#reverse-translation) → compare request and claim.
Material claims: [classify before results, stress-test before publication](statistical-validity.md).

[Pick role](#start-here). Load [one guide](#routing-load-one-file-per-task).
Find candidates from the skill directory: `rg -il -g '*.md' '^ *keywords:.*(screen reader|contrast)' .`
Replace the example terms with your topic. If nothing matches, search the full text.
Edit host deck, not installed skill.

**Default deployment target: [GitHub Pages](setup-publish.md) over HTTPS**, including
standalone and paper decks. Respect an existing host or an explicit alternative.
Design and verify for HTTP(S). Don't avoid workers or add `file://` fallbacks
unless direct file playback is explicitly required. A ZIP is packaging, not a playback mode.
Targeting Pages does not authorize publication or changes to site settings.

New deck: follow [creative direction](creative-direction.md). Research before
interviewing; propose an arc and storyboard before production. Interactive or
autopilot, [fill and check the nine-field contract](creative-direction.md#hand-off-to-production)
in `.github/cracktro.md` (or the [workspace member's](workspaces.md) `Cracktro.md`)
before announcing autonomous production.
Never wait indefinitely for an operator. On updates inherit the contract.

For every new non-paper deck, including standalone technical talks, run
[independent story pitches](story-pitches.md) before choosing the thesis or assigning slides.
Scan the sources for the audience's question, mechanisms, evidence and limits. Give the
same findings to three independent writers. Each pitches the **whole talk** from a different
angle. Only then does a separate Story architect synthesize one arc and explain the choice.
Splitting an outline among slide writers does not count. Papers use [Paper2Cracktro](paper/SKILL.md).

End every deck with a punchy final slide that makes its central message stick:
one takeaway, one visual. No generic thank-you, link list or recap.

**Before final handoff:** Story Rank and slide improvements are part of generation,
not a follow-up. Share previews as drafts. For standalone decks too, complete the
[construction gates](#construction-gates) before delivering a final deck link or requested export.
Regenerate exports from the reviewed revision after fixes.

Read `dataSnapshots` in the layout before research; `off` forbids data snapshots.
Follow [snapshot opt-out and source visibility](data-refresh.md#snapshot-opt-out) and relay the
setting to every researcher and author.

## Design before handoff

- Author one coherent story first. Keep every comparison, reveal and interaction usable
  in grid. Design [two-page spreads](mechanics-spatial.md) from those same slide
  IDs during generation. Use `preview()` to enlarge the existing title and
  dominant graphic, not a screenshot. Check scene breaks and both layouts;
  never fork a second storyboard.
- Plan/review: [Adventure Design](adventure.md). Fill stage with mechanism.
  Bottleneck: parcels piling against tiny gate, not KPI cards.
- **[Engine first](engine-first.md), SVG last.** Workers compute, `CracktroViz`/`CracktroDiagram`
  lay out, Sketch/3D/shaders render, one animation graph times. SVG is the surface engines
  paint, not the plan. Record `engines` per dossier; `card/finish.mjs` fails engine-free,
  hand-drawn slides without a reason. Data: also the dossier JSON's `visualization.engines`
  (not a key in a slide's `#### Visualization` Markdown field).
- Before bands: compose original [game soundtrack](soundtrack.md)
  ([hook, groove, action sounds](soundtrack-composition.md)). One tune across holds/navigation.
  Layer parts and one-shots; never restart. Keep actions clear on mute.
- Before each substantive band: [metaphor pass](metaphors.md#metaphor-pass),
  [`node metaphors/catalog.mjs search`](metaphors/catalog.md).
  [Living metaphors](metaphors.md): predict, intervene, observe.
- Before choosing medium: [six spatial questions](cracktro3d-storytelling.md#spatial-check).
  Record `spatial` per dossier. Any yes: include one [3D recipe](cracktro3d-recipes.md)
  candidate. Choose clarity over novelty. Precise comparisons, lookup, ordinary charts, code,
  tables, long arguments: 2D. Depth between flat readings: try
  [hybrid](cracktro3d-recipes.md#hybrid-transitions) on same presenter graph.
- [Image direction](images.md): vector art over raster; raster only for photos/realistic renders.
  Diagrams and charts are engine output, not illustrations.
  Every child gets brief plus independent flags: `imageGeneration` (slides),
  `thumbnailGeneration` (social/loading covers, default `on`).
  `off` or opt-out: **no tool discovery, generation or AI edits** for that use,
  brand tools included. Reuse approved assets. Require [provenance](image-assets.md)
  and independent [render review](image-quality.md). Generated or materially AI-edited
  slide images: visible **Made by AI**.
- Animate turning points. Use stills for contrast. Plan holds at story/metaphor review.
  Share signals on one [animation graph](animation-graph.md) per slide. [Ambient motion](ambient.md):
  characters, machinery, scenery only; never measurements or prose. Compare Q off in browser.
  Never count idle motion as step, interaction, simulation or liveness.
- Story boxes, cards, comparisons: default to [presenter steps](mechanics-steps.md#boxes-and-changing-readouts).
  Animate text changes in place. Reduced motion: same steps, full text.

## Start here

- **Repository storytelling:** start source research with [architecture discovery](architecture.md).
  Use C4 by default. Have the researcher scan, import or reconstruct the audience's path,
  check it against source and return evidence and gaps before pitches. A diagram is optional.
  Skip for unrelated tasks.
- **Paper/arXiv/PDF**: choose the [draft or full Paper2Cracktro path](paper/SKILL.md)
  before scaffolding; it replaces repo inventory and the default arc.
  Any deck: [playtest](playtest/SKILL.md) to diagnose, [optimize](optimize/SKILL.md) for bounded revisions.
- **No JS**: keep `<noscript>` title and reload instructions. [slides.pdf](pdf.md#viewing-without-javascript)
  requested or published? Rerender after edits, before staging: `node <skill-dir>/pdf.mjs`.
  Build never renders it.
- **Analysis only** ([CAO](cao-mining.md), [GitHub issues and PRs](github-usage-mining.md),
  Work IQ): findings only. Skip deck setup.
- **Contributor activity, year in review, or activity infographic**: use the
  [multi-repo visual retrospective](github-usage-retrospective.md).
  Public Pages repos or sites default to anonymized public-data aggregates.
  Skip deck setup unless making a deck.
- **Analytical queries**: check source access first. Trace lineage and test final compositions with fixtures,
  mutations and metamorphic relations where supported. Never mutate production;
  test databases require a local-only deployment. CAO: named queries only.
  **ADX/Kusto**: [access and composition](adx-dashboard.md#1-tools-and-access) (public repo:
  refuse non-demo data), then [refresh](adx-refresh.md) before claiming results.
- **Work IQ**: [check repo](workiq.md) **before any Work IQ call**. Refuse unless private/internal.
  HBI: never save PII, private data or raw results, even temporarily. Decks: cleared aggregates only.
- **Simulation changes**: read [simulator.md](simulator.md) before model selection or coding.
- **Evolving state, feedback, accumulation, delayed effects, nonlinear
  responses or competing equilibria?** Consider a [dynamical systems
  visualization](dynamics.md). Compare a [phase recipe](dynamics/recipes.md)
  with a time plot. Observations show visited states, not a governing field.
- **Scripts**: narrowest [permission profile](script-isolation.md). Trusted code only.
  Node permissions aren't a sandbox.
- Reserve Opus or Astra with high reasoning for story planning. Use cheaper models for other work.
  Follow the [role hints](child-sessions-roles.md#roles-and-preloads)
  and [model mapping](child-sessions-coordinate.md#model-and-reasoning).
- **Slide producer** (including one-slide Story Rank refinements and remakes): verify skill version per brief.
  Preload only `remake-card.md`, layout, audience; finish with `card/finish.mjs`.
  **Rank reviewer**: only `story-rank.md` §Rubric and §Flags. Neither restarts here.
- **Coordinator**: read §Deck layout, §Audience, then `coordinator-card.md` before any phase guide.
  Load current gate only, never producer cards. Before arc/design: `node <skill-dir>/addons.mjs`
  once at host root. [Recipes](addons.md) to authors only.
- **Child sessions first** for deck creation, remakes, and multi-slide updates. Include the playback
  target in briefs. Delegate research, graph/layout precomputation and verification early;
  do not wait for compaction. Dispatch discovery, story, skin, slide production and review
  before opening their detailed inputs. Keep only routing, decisions,
  integration and user communication inline; see [dispatch rules](child-sessions-coordinate.md#dispatch-before-reading).
  Child-local inputs and release; no coordinator paths (`child-sessions-handoff.md`).
  Run up to four producers in parallel (`--port 0` each). Merge serially.
  With children or fresh subagents available, coordinator never produces or migrates slides inline.
- Text returns only. Logs/images on disk. Same revision: reuse band reviewer.
  After merge: re-extract, assign fresh reviewers.

## Deck layout (mandatory, first)

- Before creating or scaffolding, check the host root for `cracktro.workspace.json`.
  If present, follow [workspaces.md](workspaces.md) instead of standalone setup.
  Run `node <skill-dir>/workspace.mjs list`; select one member. Read its `Cracktro.md`
  or legacy layout and the shared authoring instructions. Reuse shared skins, components
  and extensions first. Keep storyboards, arcs, bands, slides, data and overrides local.
  Identify affected talks and validate all before changing shared resources. Never add
  another pin, runtime or workflow. Use the workspace preview, even for one talk.
- Host root: read `.github/cracktro.md` for `<deck>`, `<slides>`, `<serve>` (preview root),
  `url`, `audience`, optional `<tests>` (browser spec), integrations, deployment.
  `<skill-dir>` = active installation.
- Missing layout: discover via `setup.md`; use an [unpublished HTTP preview](setup-layout.md#5-write-githubcracktromd)
  if unconfirmed. Keep the hosted target.
  Don't assume gh-aw voice, asset/URL or test rules. Missing integrations: report not run.
- Before the first commit, even in a single session, check `git config user.name`
  and `git config user.email`. Preserve configured identity. Fill gaps locally or with `git -c`.
  Use `gh api user` for name (or login) and `<id>+<login>@users.noreply.github.com` only
  when the authenticated account is the intended author. Otherwise ask if available
  or defer committing and continue local work;
  never borrow another author's identity from Git history.

## Audience (authoring context)

Use layout `audience` summary and `## Audience` throughout. Before planning, backfill gaps
without waiting (`setup-layout.md` "Mine the audience"). Explicit direction wins.
Every brief: readers and assumptions, not just product users.

- Lead with reader goal. Prerequisites before use. Match primary readers' vocabulary,
  depth and pace. Specialist detail optional.
- Unfamiliar acronym: [link first on-slide use only](acronym-definitions.md). Name slide in briefs.
- Map terms, dependencies and story path via [ontology](repo-analysis.md#map-the-project-before-outlining),
  even with explorer off. The published snapshot can also drive a deck-wide
  [checkpoint](checkpoints.md): `checkpoints: on|off` (default `off`, needs `ontology: on`).
- Simplify the explanation, never the truth. Keep sources, uncertainty, limits, measured/synthetic labels.

## Construction gates

Run in order, even for an unpublished demo. Keep [generation report](story-rank-procedure.md#generation-report)
current. Track Pages separately.

1. Public repo: at least one measured story. Commit `refresh/<slug>.md`. Separate excerpts
   from measurements. [Live data optional](data-refresh-live.md#optional-live-data-on-the-presentation-stage).
2. Story Rank all non-frozen slides, title and headers included. Follow
   [story-rank-procedure.md](story-rank-procedure.md) end to end: `signals` → judge every
   `judge:` ID with fresh reviewer subagents (§Judge) → `store` or `score --store` → `rank`.
   The CLI never scores; judging is your job, not an editorial hand-off. "Run Story Rank" or
   "rerank" means the whole loop, including `--fresh` rejudging, never just the gate.
   Full current extract: `rank --summary --require-ranks`. Require **≥80% at 85+**,
   **all at 70+**, **boringness ≤1/3**. `below`, boringness failures, `missing`: empty.
   Check current [finale](story-rank-procedure.md#finale-gate) separately: **90+**.
   Require and report [liveness](story-rank.md#deck-liveness). Fix quiet stretches.
   A requested higher score is an acceptance threshold, never an assigned score.
   Missing browser or reviewer evidence blocks the gate. Never invent scores or substitute `score --store`.
   Unscored or `judge:` IDs are not a blocker: produce the reviews. Block only when the browser
   or reviewer subagents are unavailable.
   Match reviewed IDs to the full non-frozen slide list, not just counts. `signals` and
   `liveness` alone are not Story Rank. Fix failing slides, not just the report: address
   floor, boringness, finale, liveness and requested minimums, then enough misses for the 85+ share.
   After each batch, re-extract the full deck, independently review renders and re-rank.
   [Three refinement rounds maximum](story-rank-procedure.md#bounded-refinement) after baseline
   across Rank gates. Stalled? Change concept. Missing evidence: blocked. Exhausted with
   unmet gates: incomplete. Keep the draft and report affected IDs and next fixes.
3. Run `story/check.mjs` and evidence check. Zero items: no pass.
   Freshness: `story/rank.mjs signals`. Report `--no-rank` as opt-out, never pass.
4. Customize `favicon.svg`; inspect at 16 × 16. Render and inspect the matching
   [logo sticker](default-deck-theme.md#logo-sticker) for this deck.
   Ship [social card](setup-layout.md#favicon-and-social-card) unless `thumbnailGeneration: off`
   **and** no cover supplied. Before staging: `node <skill-dir>/verify/social-card.mjs --write`.
   Inspect thumbnail. Final revision: verify without `--write`. Deployed: `--live`.
   AI-generated/edited thumbnails: visible **Made with AI** on image.
5. Render **single-image mosaic of all impacted slides**:
   `node <skill-dir>/verify/shoot.mjs <deck-url> <impacted-slide-ids> --out screenshots --image-width 640 --mosaic screenshots/deck-mosaic.png --mosaic-width 960`.
   Include [indirect effects](setup-verify.md#required-impacted-slide-mosaic).
   New deck or global change: omit ids. Inspect PNG for pace, variety, consistency,
   missing/blank slides. Still review slides and steps; recapture details at full resolution.
   Also run `node <skill-dir>/verify/spatial.mjs <deck-url>` and report the
   [spatial pane quality](mechanics-spatial.md#validate-both-layouts) metric.
   Review every spread: each pane needs its title and a focused graphic, not a
   miniature slide. Fix missing or dense parts; explain any heuristic false positives.
   Fix, regenerate, hand off local path. Never commit captures.
   Missing browser: report blocked.
   Compare the [whole experience](creative-direction.md#review-the-complete-experience)
   to the contract and storyboard with editorial and playtest evidence.
6. Report minimum, median, 85+ share and required count, ids below 85 (flag below 70),
   measured source and snapshot.

`verify/ci.mjs` covers source/build/lint/voice and optional smoke/overflow, not gates 2-5.

## Repository context

- Resolve repo: `. <skill-dir>/refresh/repo.sh` or `repo()` from `refresh/repo.mjs`.
  Published URL: layout `url` only.
- Skill missing? Reinstall layout pin ([tarball](setup-install.md#fast-install-from-a-release-tarball),
  [SAML fallback](setup-install.md#when-saml-blocks-github-cli)).

## Version and source

- [Upstream releases](https://github.com/githubnext/cracktro/releases) only. Replace vendored copies.
- `node <skill-dir>/scaffold.mjs --version`: `metadata.github-ref` (with `metadata.github-repo`)
  or `unversioned`. Never infer from HEAD/latest. Deck: `CracktroDeck.release`, slide map (G).

## Agent navigation and maintenance

- Find Id and Summary in `<slides>` before opening `<deck>/deck/<id>.js`.
  Link `#<id>`, never `#N`. [Ownership and schema](deck-files.md).
- `#### Frozen`: edit only when named in request. `#### Rank`: `story/rank.mjs store` only.
  `#### Evidence`: staleness (`staleness.md`).
- Add/move/rename/reword: update [slide list](slides.md) together. Indexed? Edit `slides/<id>.md`;
  index only for membership/order. Summary: lasting takeaway, not counts/dates.
- No band prefix on content headings. Captions: Host/Builder dialogue (`voice.md`),
  not slide text. Captions changed? Refresh recorded voice.

## Routing: load one file per task

Open `<prefix>-<part>.md` directly (e.g. `setup-publish.md`). Use routers for multipart tasks.

| File | Load when |
|---|---|
| `coordinator-card.md` | Dispatch, text-only review, integration, reports. |
| `creative-direction.md` | Research-informed interview, autopilot, band map, visual pre-production, handoff and creative review. |
| `remake-card.md` | One assigned slide. |
| `child-sessions.md` | `child-sessions-*`: **coordinate** rules, ports · **handoff** inputs, skill · **roles** preloads, brief · **review** visual, integrated · **restart** checkpoints. |
| `default-deck.md` | Repository talk gates; `default-deck-*`: context, inventory, evidence, arc, theme, synth, slides, review. |
| `paper/SKILL.md` · `playtest/SKILL.md` · `optimize/SKILL.md` | Scientific storytelling · blind browser sessions · controlled narrative experiments. |
| `update.md` | Deck edits, upgrades. |
| [Spatial layout](mechanics-spatial.md) | Graphic novel previews, camera beats, grid round trips and spread exports. |
| `setup.md` | `setup-*`: **install** pin, SAML · **discover** docs, preview · **layout** `.github/cracktro.md`, scaffold, favicon · **publish** Pages · **build** host build, bundle · **verify** smoke, overflow. |
| `storytelling.md` | `story-*`: **intent** · **evidence** · **craft** · **delight** · **review** · **dossier** storage, `check.mjs`. |
| `survey-design.md` | Entry/exit questions, predictions, votes, reveals. |
| `story-rank.md` | Rubric, flags; `story-rank-*`: **procedure** extract, judge, store · **remake** band passes. |
| `mechanics.md` | `mechanics-*`: **slides** files · **steps** · **lifecycle** transitions · **diagrams** · **styling** CSS · **ui** · **automation** `whenSettled`, verify CLIs. |
| [reactive.md](reactive.md) | `CracktroReactive` (`services.reactive` / `reactive.js`): signals (`state`, `derived`, `effect`, `batch`), `createScope`, linear-time DOM reconciliation (`render`, `keyed`, `slot`) for dialogs, toolbars and stateful panels. |
| `slide-patterns.md` | `slide-patterns-*`: **archetypes** · **timeline** `aw.*` · **title** · **cookbook** builders, icons, sound. |
| `visual-language.md` | `visual-language-*`: **intents** · **techniques** · **motion** · **record** Visualization field. |
| [Sketch storytelling](sketch-storytelling.md) | Explore thumbnails, storyboard a drawing or invite a prediction. [Sketch API](sketch.md) · [examples](sketch/examples/index.html). |
| [engine-first.md](engine-first.md) | Pick runtime engines before drawing: story job → engine, paper figures, dossier `engines`, `story/engines.mjs`. |
| `visualization-engines.md` | `CracktroViz` catalog, layouts, Plot statistics, worker and graph bindings, interactive lab, [Test of Time recipes](visualizations/test-of-time.md). |
| [d3.md](d3.md) | D3 v7-style code (`data(rows, d => d.id).join()`, scales, axes, shapes, transitions) via `CracktroD3.story`; join keys become mark ids. |
| [animation-graph.md](animation-graph.md) | Coordinate motion, simulations, shaders, 3D and sound via `graph`: signals, tracks, beats, CSS/MSAGL sync, stills. |
| [animation-graph-v2.md](animation-graph-v2.md) | Animation Graph v2 migration playbook: dry run, convert slides and integrations, verify parity, roll back. |
| `ambient.md` | Hold motion [recipes](ambient/catalog.md): HTML/SVG, Canvas, 3D, simulations, shaders. |
| [soundtrack.md](soundtrack.md) | Game audio: [composition](soundtrack-composition.md), continuous music, action sounds, [recipes](soundtrack-recipes.md), listening checks and [sources](soundtrack-references.md). |
| `data-stories.md` | `data-story-*`: **apis** `CracktroMeasurements`, `CracktroPlot` · **recipes**. |
| `theme.md` | `theme-*`: **skins** built-in, GitHub templates · **design** new skin · **schemes** light, color-vision. |
| `metaphors.md` | Metaphor pass, band liveness, [catalog](metaphors/catalog.md), `metaphors/run.mjs`. |
| `simulator.md` | Every simulation. `simulator-*`: **catalog** · **engineering** · **statistics** (`sim/catalog.md`) · **pde** · **physics** · **authoring** · **slides** · **knobs** · **protocol**; concepts `simulation/SKILL.md`. |
| [dynamics.md](dynamics.md) | `CracktroDynamics` (`--with phase`): state-space analysis, [models](dynamics/models.md), [story recipes](dynamics/recipes.md) and [rendering](dynamics/rendering.md). For stock–flow workers keep `CracktroSim.dynamics`. |
| `graph.md` | Graphs beyond ~40 nodes. `graph-*`: **slide** options, lazy · **input** nodes, `.cgl` · **layout** routing, precompute · **tours** · **viewer** API, skins · **demos**; engine `msagl/SKILL.md`. |
| [Repository architecture](architecture.md) | Discover existing models, reconstruct missing paths, review C4 views and compile tours. |
| [technical diagrams](technical-diagrams.md) | Prefer `CracktroDiagram` over handwritten SVG for architecture, workflow, data flow, lifecycle, tree, sequence, timeline and execution waterfall. |
| [Semantic icons](icons.md) | Prefer `icon: "ci.runner"` to custom SVG. Find technology marks, infrastructure symbols and independent execution badges; reuse IDs across graphs, cards and 3D. |
| `diagram-layout.md` | Static routed SVG. `diagram-*`: **spec** · **fixed** placement · **output** formats, `--emit js`. |
| `room.md` | Live audience. `room-*`: **setup** tunnel, QR · **api** · **activities** quizzes, votes · **pipe** · **security**. |
| `uas-explorer.md` | Recorded agent sessions. `uas-explorer-*`: **slide** · **data** · **modules**; acquire: `refresh/uas-recordings.md`. |
| `repotown.md` | RepoTown cutscenes or game; `repotown-release.md` vendoring, upgrades. |
| `data-refresh.md` | Measurements and refresh plans; `data-refresh-live.md` live data on stage. |
| `bibliography.md` | Public sources, CSL-JSON, citations, `hbib(ref, label)` migration, index, Ontology explorer. |
| `blocked-resources.md` | Sources a cloud sandbox cannot fetch: inventory, outside-sandbox agent prompts, PR comment handoff, resolution checks. |
| `checkpoints.md` | `checkpoints: on`: deck-wide self-test from the ontology, question shapes, verb wording. |
| `brand.md` · `brand-grid.md` | Colour, accent, typography · logo grids. |
| `concept-style.md` · `guide-style.md` | Concept interludes · guide-slide examples. |
| `interaction-design.md` | Reader actions. |
| `content-rules.md` | Before public copy, data, people, images or links. |
| `speaker-notes.md` · `voice.md` | Speaker notes · recorded voice, caption sync. |
| `a11y.md` · `diagnose.md` | Accessibility · rendering or step defects. |
| `localization.md` | JSON language resources, toolbar language control and corrected layouts. Start a second session as an independent LLM judge; fix and recheck translations before acceptance. |
| `perf.md` · `debug.md` | Runtime budgets · `CracktroDebug` logging. |
| `arrows.md` · [shaders.md](shaders.md) | SVG arrows, wires · [shader presets and operations](shaders/catalog.md), graph bindings, simulation, GLSL and 3D materials. |
| [cracktro3d-storytelling.md](cracktro3d-storytelling.md) | Concept selection before layout · spatial check, staging, camera beats and stills. |
| [cracktro3d-recipes.md](cracktro3d-recipes.md) | Story question → [recipe and example](cracktro3d/recipes/). |
| [Art direction](art-direction.md) | Optional composition, staging and review for 2D, spatial or hybrid scenes. |
| [Hybrid 2D/3D](cracktro3d-recipes.md#hybrid-transitions) | Preserve identity through depth between flat views. |
| [cracktro3d.md](cracktro3d.md) | WebGL2 API · lifecycle, graph, simulation, materials, native passes and performance. |
| [cracktrocad.md](cracktrocad.md) | CracktroCAD: parametric mechanical parts, housings, blueprints, dimensions, sketch annotations, shader finishes, exploded assemblies. |
| [voxels.md](voxels.md) | CracktroVoxels: layers, sections, propagation in bounded GPU volumes. |
| `kinetic.md` · `treemap.md` | Animated code · weighted trees. |
| [GitHub usage mining](github-usage-mining.md) | [Metadata collection](github-usage-collect.md) · [issue/PR lifecycle](github-usage-lifecycle.md) · [multi-repo contributor activity](github-usage-retrospective.md). Skip deck setup unless a deck is requested. |
| `cao-mining.md` | CAO campaigns, failures, AI Credits. Analysis-only reports skip deck layout and authoring. |
| `github-actions.md` | GitHub Actions CI/CD decks. |
| `gh-aw-data.md` · `gh-aw-experiments.md` | gh-aw run/cost data · experiments in flight. |
| `ado-pipelines.md` · `adx-dashboard.md` · `adx/query-intent.md` · `adx-refresh.md` · `workiq.md` | Azure DevOps ado-aw · ADX/Kusto access, measurement contracts, KQL checks and refresh · Microsoft 365. |
| `repo-analysis.md` · `git-history-visualization.md` | Repository analysis · Git heatmaps. |
| `refresh/evidence.md` · `refresh/README.md` · `staleness.md` | Show excerpts · refresh paths · staleness. |
| `temporal-charts/research.md` · `trace-exploration.md` | Playback vs history · recorded traces. |
| `lsp.md` · `codegraph.md` · `qmd.md` | Call graphs · code graph without servers · semantic search. |
| `lean.md` · `learning/SKILL.md` | Lean 4 proofs · workshops only. |
| `workflow-prompts.md` · `asset-generator.md` | Prompt lines · GitHub-skin artwork MCP. |
| `images.md` · `image-patterns.md` · `image-generation.md` | Art direction, composition and optional authoring tools. |
| `pdf.md` · `readme-gallery.md` | No-JavaScript fallback, PDF export, LinkedIn (`linkedin/README.md`) · PR screenshots. |
| `deck-files.md` · `runtime-bugs.md` | File ownership, slide object · runtime defects, reflection. |

## People, content and colour

- `people: mascots` (default): Mona and Ducky. `people: github`: host consent required.
  Never generate/redraw [GitHub mascots](content-rules.md).
- `engines: random`: seeded variety, not actual workflow engine.
- Chrome: one accent. Stage: vivid art (`brand.md`). Resolve typography variables.
- `scheme: "auto"` unless explicitly asked for `"light"`/`"dark"`. Define colours for
  [both](theme-schemes.md). No wavy text. Opposing states: blue/orange plus label,
  icon or dash; never red/green alone.
- Open: [demo title](slide-patterns-title.md), then [seven-second hook](story-craft.md#the-hook-slide)
  in solo band.

## Preview loop

- **User:** `<deck>/index.html` created? Immediately start [dedicated preview](setup-discover.md#dedicated-user-preview)
  in integrated checkout. Verify and share URL before authoring. Keep running through handoff.
  Cloud sandbox, Codespaces or other remote browser: [forwarded origin](setup-discover.md#remote-sandbox-preview),
  never `--port 0` loopback (403 `Host is not allowed`).
- **Agent:** separate server and tab. Printed URL only
  (loopback, `no-store`, no injected metadata). No layout: `--dir DIR`; files above: add
  `--serve ROOT`. Check integrated preview too.

  ```bash
  node <skill-dir>/serve.mjs --port 0
  ```

- **Both layouts:** switch with **I** mid-build, zoom out with **Esc**, reopen with **Enter**,
  switch back. Verify the same step, input, audio and hash. Check the full spread
  at thumbnail size and inspect the [reduced-motion path](mechanics-spatial.md#validate-both-layouts).
- **Publish:** disable JS, reload build. Expect landing page, not loader.
  **View slides (PDF)** only with `slides.pdf` beside `index.html`. Open; verify current slides.
- **[ZIP](verify/smoke.md#standalone-archive-handoff) if requested:** test fresh extraction in recipient launch mode.

After each edit:

1. `node --check` `<deck>/deck.js` and each edited JavaScript file.
2. Reload; check console and network failures.
3. Jump by `#<id>`; Right/Space steps, Cmd/Alt+Right skips steps.
4. Await `CracktroDeck.deck().whenSettled({ timeout: 10000 })`, never a fixed sleep
   ([mechanics-automation.md](mechanics-automation.md)).
5. Find defects with `node <skill-dir>/verify/diagnose.mjs <url> scan <id> --errors`, then
   `explain` and fix the named `source` ([diagnose.md](diagnose.md)).
6. Capture `.stage` (1920×1080); verify the hash did not advance.

One slide, one browser launch: `node <skill-dir>/verify/slide.mjs [url] <id> --out <dir> --sheet
--diagnose --signals --brief --json report.json` ([output guide](verify/smoke.md)).
Omit the positional URL to serve the nearest configured layout.
Check text contrast in both themes: `node <skill-dir>/a11y/lint-contrast.mjs <url> --slides <id>`
([first-use setup is automatic](a11y.md#lint-slide-contrast)).

## Tests and pull requests

- Run layout integrations, host tests, and `node <skill-dir>/verify/ci.mjs --serve`.
  For configured host tests, append `--tests <path>` for each file or directory;
  this lints them but does not run the host suite. Missing required tests: report blocked.
  No duplicate engine tests in host. Missing dependencies/layout/browser/voice: blocked, not passed.
- Slide PRs: if GitHub user attachments unavailable, skip screenshots. Otherwise embed
  [screenshots](readme-gallery.md#pr-screenshots) in **PR description**.
  New: one per slide. Updated: **before and after** side by side. Never commit captures.
